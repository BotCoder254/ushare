import Parse from 'parse/dist/parse.min.js';
import { POLL_STATUS, RESULT_VISIBILITY } from '../utils/constants';

// Initialize Parse
const initializeParse = () => {
  Parse.initialize(
    process.env.REACT_APP_PARSE_APP_ID || 'JSgvnoaNwaGZNABxvvgnazmARrxgPzysqbkThLuY',
    process.env.REACT_APP_PARSE_JS_KEY || 'F88NT4zPeEuNOU23ONwY3vNpz3mfXAapMQeJ7oKw'
  );
  Parse.serverURL = process.env.REACT_APP_PARSE_SERVER_URL || 'https://parseapi.back4app.com';
};

// Call initialization
initializeParse();

// Poll Service
export const PollService = {
  // Create a new poll
  async createPoll(pollData, user) {
    const Poll = Parse.Object.extend('Poll');
    const poll = new Poll();
    
    poll.set('title', pollData.title);
    poll.set('description', pollData.description || '');
    poll.set('choices', pollData.choices.map((choice, index) => ({
      id: index,
      text: choice,
      votes: 0,
      image: null
    })));
    poll.set('author', user);
    poll.set('status', POLL_STATUS.ACTIVE);
    poll.set('voteType', pollData.settings.voteType || 'single');
    poll.set('allowMultiple', pollData.settings.allowMultiple);
    poll.set('allowVoteChange', pollData.settings.allowVoteChange || false);
    poll.set('anonymous', pollData.settings.anonymous);
    poll.set('showResults', pollData.settings.showResults);
    poll.set('requireAuth', pollData.settings.requireAuth);
    poll.set('tags', pollData.tags || []);
    poll.set('viewCount', 0);
    poll.set('likeCount', 0);
    poll.set('commentCount', 0);
    poll.set('trendingScore', 0);
    poll.set('likedBy', []);
    poll.set('votedBy', []);
    poll.set('userVotes', {});
    
    if (pollData.settings.expiresAt) {
      poll.set('expiresAt', new Date(pollData.settings.expiresAt));
    }
    
    const savedPoll = await poll.save();
    
    // Update trending score asynchronously
    this.updateTrendingScore(savedPoll.id);
    
    return savedPoll;
  },

  // Get polls with pagination and filtering
  async getPolls({ page = 0, limit = 10, filter = 'all', user = null }) {
    const query = new Parse.Query('Poll');
    
    // Apply filters
    switch (filter) {
      case 'trending':
        query.descending('trendingScore');
        query.greaterThan('trendingScore', 0);
        break;
      case 'recent':
        query.descending('createdAt');
        break;
      case 'following':
        if (user) {
          const followQuery = new Parse.Query('Follow');
          followQuery.equalTo('follower', user);
          const following = await followQuery.find();
          const followingIds = following.map(f => f.get('following').id);
          query.containedIn('author', followingIds.map(id => ({ __type: 'Pointer', className: '_User', objectId: id })));
        }
        break;
      case 'my':
        if (!user) throw new Error('Authentication required for my polls');
        query.equalTo('author', user);
        query.equalTo('status', POLL_STATUS.ACTIVE);
        break;
      case 'drafts':
        if (!user) throw new Error('Authentication required for draft polls');
        query.equalTo('author', user);
        query.equalTo('status', 'draft');
        
        // Include author data for proper formatting
        query.include(['author']);
        query.limit(limit);
        query.skip(page * limit);
        query.descending('createdAt');
        
        const draftResults = await query.find();
        return draftResults.map(poll => this.formatPoll(poll, user));
        
      case 'liked':
        if (!user) throw new Error('Authentication required for liked polls');
        
        // Get polls that the user has liked
        const likedQuery = new Parse.Query('Poll');
        likedQuery.equalTo('likedBy', user.id);
        likedQuery.include(['author']);
        likedQuery.limit(limit);
        likedQuery.skip(page * limit);
        likedQuery.descending('createdAt');
        
        const likedResults = await likedQuery.find();
        return likedResults.map(poll => this.formatPoll(poll, user));
        
      case 'saved':
        if (!user) throw new Error('Authentication required for saved polls');
        
        // Get polls that the user has saved/bookmarked
        const SavedPoll = Parse.Object.extend('SavedPoll');
        const savedQuery = new Parse.Query(SavedPoll);
        savedQuery.equalTo('user', user);
        savedQuery.include('poll');
        savedQuery.include('poll.author');
        savedQuery.limit(limit);
        savedQuery.skip(page * limit);
        savedQuery.descending('createdAt');
        
        const savedPolls = await savedQuery.find();
        const polls = savedPolls.map(saved => saved.get('poll')).filter(Boolean);
        return polls.map(poll => this.formatPoll(poll, user));
        
      default:
        query.descending('createdAt');
    }
    
    // Only show active polls by default (except for drafts and my polls)
    if (filter !== 'my' && filter !== 'drafts') {
      query.equalTo('status', POLL_STATUS.ACTIVE);
    }
    
    query.include(['author']);
    query.limit(limit);
    query.skip(page * limit);
    
    const results = await query.find();
    return results.map(poll => this.formatPoll(poll, user));
  },

  // Get a single poll by ID
  async getPoll(pollId, user = null) {
    const query = new Parse.Query('Poll');
    query.include(['author']);
    
    const poll = await query.get(pollId);
    
    // Increment view count
    poll.increment('viewCount');
    poll.save();
    
    return this.formatPoll(poll, user);
  },

  // Vote on a poll
  async vote(pollId, voteData, voteType = 'single', user = null, anonymousId = null) {
    const poll = await new Parse.Query('Poll').get(pollId);
    
    // Check if poll is still active
    if (poll.get('status') !== POLL_STATUS.ACTIVE) {
      throw new Error('Poll is no longer active');
    }
    
    // Check if poll has expired
    const expiresAt = poll.get('expiresAt');
    if (expiresAt && new Date() > expiresAt) {
      throw new Error('Poll has expired');
    }
    
    const userId = user?.id || anonymousId;
    const votedBy = poll.get('votedBy') || [];
    const userVotes = poll.get('userVotes') || {};
    const allowVoteChange = poll.get('allowVoteChange') || false;
    
    // Check if user has already voted (unless vote changes are allowed)
    if (votedBy.includes(userId) && !allowVoteChange) {
      throw new Error('You have already voted in this poll');
    }
    
    // Always ensure voteData is an array to fix schema mismatch
    const normalizedVoteData = Array.isArray(voteData) ? voteData : [voteData];
    
    // Create vote record
    const Vote = Parse.Object.extend('Vote');
    const vote = new Vote();
    vote.set('poll', poll);
    vote.set('user', user);
    vote.set('anonymousId', anonymousId);
    vote.set('voteType', voteType);
    vote.set('voteData', normalizedVoteData); // Always store as array
    vote.set('ipAddress', null); // Would be set by Cloud Code
    vote.set('timestamp', new Date());
    
    // Anti-abuse tracking
    vote.set('userAgent', navigator.userAgent);
    vote.set('sessionId', this.getSessionId());
    
    await vote.save();
    
    // Update poll vote counts based on vote type
    const choices = poll.get('choices') || [];
    let choiceIndices = normalizedVoteData; // Use the normalized array
    
    switch (voteType) {
      case 'single':
        // Already normalized above
        break;
      case 'multiple':
        choiceIndices = voteData;
        break;
      case 'ranked':
        choiceIndices = voteData;
        // For ranked voting, we might want to weight the votes
        break;
      case 'weighted':
        // voteData is an object with choice indices as keys and weights as values
        choiceIndices = Object.keys(voteData).map(Number);
        break;
      case 'delegated':
        // Handle delegation - this would require more complex logic
        if (voteData.delegatedTo) {
          // Store delegation info but don't update choice counts yet
          poll.set('delegations', {
            ...poll.get('delegations') || {},
            [userId]: voteData.delegatedTo
          });
        }
        break;
      default:
        choiceIndices = Array.isArray(voteData) ? voteData : [voteData];
        // Ensure voteData is stored as an array
        vote.set('voteData', choiceIndices);
    }
    
    // Update choice vote counts
    if (voteType !== 'delegated') {
      choiceIndices.forEach(index => {
        if (choices[index]) {
          const weight = voteType === 'weighted' ? (voteData[index] || 1) : 1;
          choices[index].votes = (choices[index].votes || 0) + weight;
        }
      });
      
      poll.set('choices', choices);
      poll.increment('totalVotes');
    }
    
    poll.addUnique('votedBy', userId);
    poll.set('userVotes', { ...userVotes, [userId]: voteData });
    
    await poll.save();
    
    // Update trending score
    this.updateTrendingScore(pollId);
    
    return this.formatPoll(poll, user);
  },

  // Get session ID for anti-abuse tracking
  getSessionId() {
    let sessionId = sessionStorage.getItem('voteflow_session_id');
    if (!sessionId) {
      sessionId = 'session_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
      sessionStorage.setItem('voteflow_session_id', sessionId);
    }
    return sessionId;
  },

  // Change vote (if allowed)
  async changeVote(pollId, voteData, voteType = 'single', user = null, anonymousId = null) {
    const poll = await new Parse.Query('Poll').get(pollId);
    
    if (!poll.get('allowVoteChange')) {
      throw new Error('Vote changes are not allowed for this poll');
    }
    
    const userId = user?.id || anonymousId;
    
    // Always ensure voteData is an array to fix schema mismatch
    const normalizedVoteData = Array.isArray(voteData) ? voteData : [voteData];
    
    // Find and update existing vote
    const voteQuery = new Parse.Query('Vote');
    voteQuery.equalTo('poll', poll);
    if (user) {
      voteQuery.equalTo('user', user);
    } else {
      voteQuery.equalTo('anonymousId', anonymousId);
    }
    
    const existingVote = await voteQuery.first();
    
    if (existingVote) {
      // Remove old vote counts
      const oldVoteData = existingVote.get('voteData');
      const oldVoteType = existingVote.get('voteType');
      
      // Update the vote record
      existingVote.set('voteData', normalizedVoteData);
      existingVote.set('voteType', voteType);
      existingVote.set('timestamp', new Date());
      await existingVote.save();
      
      // Recalculate vote counts (this could be optimized)
      await this.recalculateVoteCounts(pollId);
      
      return this.formatPoll(poll, user);
    } else {
      // No existing vote found, create new one
      return this.vote(pollId, voteData, voteType, user, anonymousId);
    }
  },

  // Recalculate vote counts for a poll
  async recalculateVoteCounts(pollId) {
    const poll = await new Parse.Query('Poll').get(pollId);
    const voteQuery = new Parse.Query('Vote');
    voteQuery.equalTo('poll', poll);
    
    const votes = await voteQuery.find();
    const choices = poll.get('choices') || [];
    
    // Reset vote counts
    choices.forEach(choice => {
      choice.votes = 0;
    });
    
    let totalVotes = 0;
    
    // Recalculate from all votes
    votes.forEach(vote => {
      const voteData = vote.get('voteData');
      const voteType = vote.get('voteType');
      
      let choiceIndices = [];
      
      switch (voteType) {
        case 'single':
          choiceIndices = Array.isArray(voteData) ? voteData : [voteData];
          break;
        case 'multiple':
        case 'ranked':
          choiceIndices = voteData;
          break;
        case 'weighted':
          choiceIndices = Object.keys(voteData).map(Number);
          break;
        default:
          choiceIndices = Array.isArray(voteData) ? voteData : [voteData];
      }
      
      choiceIndices.forEach(index => {
        if (choices[index]) {
          const weight = voteType === 'weighted' ? (voteData[index] || 1) : 1;
          choices[index].votes += weight;
        }
      });
      
      if (voteType !== 'delegated') {
        totalVotes++;
      }
    });
    
    poll.set('choices', choices);
    poll.set('totalVotes', totalVotes);
    await poll.save();
  },

  // Like/unlike a poll
  async toggleLike(pollId, user) {
    if (!user) throw new Error('Authentication required');
    
    const poll = await new Parse.Query('Poll').get(pollId);
    const likedBy = poll.get('likedBy') || [];
    const isLiked = likedBy.includes(user.id);
    
    if (isLiked) {
      // Unlike
      poll.remove('likedBy', user.id);
      poll.increment('likeCount', -1);
    } else {
      // Like
      poll.addUnique('likedBy', user.id);
      poll.increment('likeCount');
    }
    
    await poll.save();
    
    // Update trending score
    this.updateTrendingScore(pollId);
    
    return { isLiked: !isLiked, likeCount: poll.get('likeCount') };
  },

  // Add comment to poll
  async addComment(pollId, content, user) {
    if (!user) throw new Error('Authentication required');
    
    const Comment = Parse.Object.extend('Comment');
    const comment = new Comment();
    comment.set('poll', { __type: 'Pointer', className: 'Poll', objectId: pollId });
    comment.set('author', user);
    comment.set('content', content);
    
    await comment.save();
    
    // Update poll comment count
    const poll = await new Parse.Query('Poll').get(pollId);
    poll.increment('commentCount');
    await poll.save();
    
    // Update trending score
    this.updateTrendingScore(pollId);
    
    return comment;
  },

  // Update trending score (would typically be done in Cloud Code)
  async updateTrendingScore(pollId) {
    try {
      const poll = await new Parse.Query('Poll').get(pollId);
      const now = new Date();
      const createdAt = poll.get('createdAt');
      const ageInHours = (now - createdAt) / (1000 * 60 * 60);
      
      const votes = poll.get('totalVotes') || 0;
      const likes = poll.get('likeCount') || 0;
      const comments = poll.get('commentCount') || 0;
      const views = poll.get('viewCount') || 0;
      
      // Simple trending algorithm (would be more sophisticated in production)
      const engagement = votes * 3 + likes * 2 + comments * 4 + views * 0.1;
      const timeDecay = Math.max(0, 1 - (ageInHours / 168)); // Decay over 1 week
      const trendingScore = engagement * timeDecay;
      
      poll.set('trendingScore', trendingScore);
      await poll.save();
    } catch (error) {
      console.error('Error updating trending score:', error);
    }
  },

  // Format poll object for frontend
  formatPoll(poll, user = null) {
    const userId = user?.id;
    const likedBy = poll.get('likedBy') || [];
    const votedBy = poll.get('votedBy') || [];
    const userVotes = poll.get('userVotes') || {};
    
    return {
      id: poll.id,
      title: poll.get('title'),
      description: poll.get('description'),
      author: poll.get('author')?.get('username') || 'Anonymous',
      authorId: poll.get('author')?.id,
      createdAt: poll.get('createdAt'),
      updatedAt: poll.get('updatedAt'),
      choices: poll.get('choices') || [],
      status: poll.get('status'),
      voteType: poll.get('voteType') || 'single',
      allowMultiple: poll.get('allowMultiple') || false,
      allowVoteChange: poll.get('allowVoteChange') || false,
      anonymous: poll.get('anonymous') || false,
      showResults: poll.get('showResults') || RESULT_VISIBILITY.AFTER_VOTE,
      requireAuth: poll.get('requireAuth') || false,
      tags: poll.get('tags') || [],
      viewCount: poll.get('viewCount') || 0,
      likeCount: poll.get('likeCount') || 0,
      commentCount: poll.get('commentCount') || 0,
      totalVotes: poll.get('totalVotes') || 0,
      trendingScore: poll.get('trendingScore') || 0,
      expiresAt: poll.get('expiresAt'),
      // User-specific data
      isLiked: userId ? likedBy.includes(userId) : false,
      hasVoted: userId ? votedBy.includes(userId) : false,
      userVotes: userId ? userVotes[userId] || [] : [],
      // Computed properties
      trending: (poll.get('trendingScore') || 0) > 10,
      expired: poll.get('expiresAt') ? new Date() > poll.get('expiresAt') : false,
      canShowResults: this.canShowResults(poll, userId, votedBy)
    };
  },

  // Determine if results should be shown
  canShowResults(poll, userId, votedBy) {
    const showResults = poll.get('showResults');
    const hasVoted = userId ? votedBy.includes(userId) : false;
    const isAuthor = userId === poll.get('author')?.id;
    const isExpired = poll.get('expiresAt') ? new Date() > poll.get('expiresAt') : false;
    
    switch (showResults) {
      case RESULT_VISIBILITY.IMMEDIATELY:
        return true;
      case RESULT_VISIBILITY.AFTER_VOTE:
        return hasVoted || isAuthor;
      case RESULT_VISIBILITY.AFTER_CLOSE:
        return isExpired || poll.get('status') !== POLL_STATUS.ACTIVE || isAuthor;
      case RESULT_VISIBILITY.NEVER:
        return isAuthor;
      default:
        return hasVoted || isAuthor;
    }
  },

  // Delete a poll
  async deletePoll(pollId, user) {
    if (!user) throw new Error('Authentication required');
    
    const poll = await new Parse.Query('Poll').get(pollId);
    
    // Check if user has permission to delete (author or admin)
    const isAuthor = poll.get('author')?.id === user.id;
    const isAdmin = user.get('role') === 'admin';
    
    if (!isAuthor && !isAdmin) {
      throw new Error('You do not have permission to delete this poll');
    }
    
    // Delete the poll
    await poll.destroy();
    
    return { success: true };
  },
  
  // Bookmark/save a poll
  async toggleBookmark(pollId, user) {
    if (!user) throw new Error('Authentication required');
    
    // Check if poll is already bookmarked
    const SavedPoll = Parse.Object.extend('SavedPoll');
    const query = new Parse.Query(SavedPoll);
    query.equalTo('user', user);
    query.equalTo('poll', { __type: 'Pointer', className: 'Poll', objectId: pollId });
    
    const existingBookmark = await query.first();
    
    if (existingBookmark) {
      // Remove bookmark
      await existingBookmark.destroy();
      return { isBookmarked: false };
    } else {
      // Add bookmark
      const savedPoll = new SavedPoll();
      savedPoll.set('user', user);
      savedPoll.set('poll', { __type: 'Pointer', className: 'Poll', objectId: pollId });
      await savedPoll.save();
      return { isBookmarked: true };
    }
  },
  
  // Save poll as draft
  async saveDraft(pollData, user) {
    if (!user) throw new Error('Authentication required');
    
    const Poll = Parse.Object.extend('Poll');
    const poll = new Poll();
    
    // Set basic poll data
    poll.set('title', pollData.title);
    poll.set('description', pollData.description || '');
    poll.set('choices', pollData.choices.filter(choice => choice.text.trim()).map(choice => ({
      text: choice.text.trim(),
      image: choice.image || null,
      description: choice.description || ''
    })));
    poll.set('author', user);
    poll.set('authorName', user.get('username') || 'Anonymous');
    poll.set('settings', pollData.settings || {});
    poll.set('tags', pollData.tags || []);
    poll.set('category', pollData.category || 'general');
    poll.set('status', 'draft'); // Mark as draft
    
    // Save the draft poll
    const savedDraft = await poll.save();
    
    return savedDraft;
  },
  
  // Get user's draft polls
  async getDraftPolls(user, page = 0, limit = 10) {
    if (!user) throw new Error('Authentication required');
    
    const query = new Parse.Query('Poll');
    query.equalTo('author', user);
    query.equalTo('status', 'draft');
    query.descending('createdAt');
    query.skip(page * limit);
    query.limit(limit);
    
    const draftPolls = await query.find();
    
    return draftPolls.map(poll => this.formatPoll(poll, user));
  },
  
  // Publish a draft poll
  async publishDraft(pollId, user) {
    if (!user) throw new Error('Authentication required');
    
    const poll = await new Parse.Query('Poll').get(pollId);
    
    // Check if user has permission to publish (author or admin)
    const isAuthor = poll.get('author')?.id === user.id;
    const isAdmin = user.get('role') === 'admin';
    
    if (!isAuthor && !isAdmin) {
      throw new Error('You do not have permission to publish this poll');
    }
    
    // Check if it's a draft
    if (poll.get('status') !== 'draft') {
      throw new Error('This poll is not a draft');
    }
    
    // Update poll status to active
    poll.set('status', POLL_STATUS.ACTIVE);
    
    // Save the poll
    const publishedPoll = await poll.save();
    
    return this.formatPoll(publishedPoll, user);
  },
  
  // Update an existing poll
  async updatePoll(pollId, pollData, user) {
    if (!user) throw new Error('Authentication required');
    
    const poll = await new Parse.Query('Poll').get(pollId);
    
    // Check if user has permission to edit (author or admin)
    const isAuthor = poll.get('author')?.id === user.id;
    const isAdmin = user.get('role') === 'admin';
    
    if (!isAuthor && !isAdmin) {
      throw new Error('You do not have permission to edit this poll');
    }
    
    // Create a new version record for versioning
    const PollVersion = Parse.Object.extend('PollVersion');
    const version = new PollVersion();
    
    // Store current poll state in version history
    version.set('poll', poll);
    version.set('title', poll.get('title'));
    version.set('description', poll.get('description'));
    version.set('choices', poll.get('choices'));
    version.set('settings', {
      voteType: poll.get('voteType'),
      allowMultiple: poll.get('allowMultiple'),
      allowVoteChange: poll.get('allowVoteChange'),
      anonymous: poll.get('anonymous'),
      showResults: poll.get('showResults'),
      requireAuth: poll.get('requireAuth'),
      expiresAt: poll.get('expiresAt')
    });
    version.set('tags', poll.get('tags'));
    version.set('category', poll.get('category'));
    version.set('versionNumber', (poll.get('versionNumber') || 1));
    version.set('editedBy', user);
    version.set('editedAt', new Date());
    
    // Save version history
    await version.save();
    
    // Update poll with new data
    poll.set('title', pollData.title);
    poll.set('description', pollData.description || '');
    
    // Only update choices if they haven't been voted on yet
    if (poll.get('totalVotes') === 0) {
      poll.set('choices', pollData.choices.filter(choice => choice.text.trim()).map(choice => ({
        text: choice.text.trim(),
        image: choice.image || null,
        description: choice.description || '',
        votes: 0
      })));
    } else {
      // If votes exist, only update text/descriptions, not structure
      const existingChoices = poll.get('choices') || [];
      const updatedChoices = existingChoices.map((choice, index) => {
        if (index < pollData.choices.length) {
          return {
            ...choice,
            text: pollData.choices[index].text.trim() || choice.text,
            description: pollData.choices[index].description || choice.description,
            image: pollData.choices[index].image || choice.image
          };
        }
        return choice;
      });
      
      poll.set('choices', updatedChoices);
    }
    
    // Update settings
    if (pollData.settings) {
      if (poll.get('totalVotes') === 0) {
        // Only allow changing vote type if no votes yet
        poll.set('voteType', pollData.settings.voteType || poll.get('voteType'));
        poll.set('allowMultiple', pollData.settings.allowMultiple !== undefined ?
          pollData.settings.allowMultiple : poll.get('allowMultiple'));
      }
      
      // These settings can be changed anytime
      poll.set('allowVoteChange', pollData.settings.allowVoteChange !== undefined ?
        pollData.settings.allowVoteChange : poll.get('allowVoteChange'));
      poll.set('anonymous', pollData.settings.anonymous !== undefined ?
        pollData.settings.anonymous : poll.get('anonymous'));
      poll.set('showResults', pollData.settings.showResults || poll.get('showResults'));
      poll.set('requireAuth', pollData.settings.requireAuth !== undefined ?
        pollData.settings.requireAuth : poll.get('requireAuth'));
      
      if (pollData.settings.expiresAt) {
        poll.set('expiresAt', new Date(pollData.settings.expiresAt));
      }
    }
    
    // Update tags and category
    poll.set('tags', pollData.tags || poll.get('tags') || []);
    poll.set('category', pollData.category || poll.get('category') || 'general');
    
    // Increment version number
    poll.increment('versionNumber');
    poll.set('lastEditedBy', user);
    poll.set('lastEditedAt', new Date());
    
    // Save the updated poll
    const updatedPoll = await poll.save();
    
    return this.formatPoll(updatedPoll, user);
  }
};

// User Service
export const UserService = {
  // Follow/unfollow user
  async toggleFollow(targetUserId, currentUser) {
    if (!currentUser) throw new Error('Authentication required');
    
    const Follow = Parse.Object.extend('Follow');
    const query = new Parse.Query(Follow);
    query.equalTo('follower', currentUser);
    query.equalTo('following', { __type: 'Pointer', className: '_User', objectId: targetUserId });
    
    const existingFollow = await query.first();
    
    if (existingFollow) {
      await existingFollow.destroy();
      return { isFollowing: false };
    } else {
      const follow = new Follow();
      follow.set('follower', currentUser);
      follow.set('following', { __type: 'Pointer', className: '_User', objectId: targetUserId });
      await follow.save();
      return { isFollowing: true };
    }
  },
  
  // Logout user
  async logout() {
    try {
      await Parse.User.logOut();
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, error: error.message };
    }
  }
};

// LiveQuery Service
export const LiveQueryService = {
  // Subscribe to poll updates
  subscribeToPoll(pollId, callback) {
    try {
      const query = new Parse.Query('Poll');
      query.equalTo('objectId', pollId);
      
      const subscription = query.subscribe();
      
      if (subscription && typeof subscription.on === 'function') {
        subscription.on('update', callback);
        return subscription;
      } else {
        console.warn('LiveQuery not available, falling back to polling');
        return null;
      }
    } catch (error) {
      console.error('LiveQuery subscription error:', error);
      return null;
    }
  },

  // Subscribe to poll feed updates
  subscribeToPollFeed(filter, user, callback) {
    try {
      const query = new Parse.Query('Poll');
      
      switch (filter) {
        case 'trending':
          query.descending('trendingScore');
          break;
        case 'recent':
          query.descending('createdAt');
          break;
        case 'following':
          if (user) {
            // This would need to be implemented with proper following logic
          }
          break;
        default:
          query.descending('createdAt');
      }
      
      query.equalTo('status', POLL_STATUS.ACTIVE);
      query.limit(50); // Limit for performance
      
      const subscription = query.subscribe();
      
      if (subscription && typeof subscription.on === 'function') {
        subscription.on('create', callback);
        subscription.on('update', callback);
        subscription.on('delete', callback);
        return subscription;
      } else {
        console.warn('LiveQuery not available, falling back to polling');
        return null;
      }
    } catch (error) {
      console.error('LiveQuery subscription error:', error);
      return null;
    }
  }
};

// Trending Service
export const TrendingService = {
  // Get trending polls
  async getTrendingPolls(timeframe = 'day', limit = 10) {
    const query = new Parse.Query('Poll');
    
    // Calculate time range based on timeframe
    const now = new Date();
    let startTime;
    
    switch (timeframe) {
      case 'hour':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
    
    query.greaterThan('createdAt', startTime);
    query.equalTo('status', POLL_STATUS.ACTIVE);
    query.descending('trendingScore');
    query.include(['author']);
    query.limit(limit);
    
    try {
      const results = await query.find();
      return results.map(poll => ({
        id: poll.id,
        title: poll.get('title'),
        author: poll.get('author')?.get('username') || 'Anonymous',
        votes: poll.get('totalVotes') || 0,
        trend: this.calculateTrendPercentage(poll),
        category: poll.get('category') || 'General',
        timeAgo: this.formatTimeAgo(poll.get('createdAt')),
        trendingScore: poll.get('trendingScore') || 0
      }));
    } catch (error) {
      console.error('Error fetching trending polls:', error);
      return [];
    }
  },

  // Get trending tags
  async getTrendingTags(timeframe = 'day', limit = 5) {
    try {
      // This would ideally be done with aggregation or a separate Trending collection
      const query = new Parse.Query('Poll');
      const now = new Date();
      let startTime;
      
      switch (timeframe) {
        case 'hour':
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
          break;
        case 'day':
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        default:
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      }
      
      query.greaterThan('createdAt', startTime);
      query.equalTo('status', POLL_STATUS.ACTIVE);
      query.exists('tags');
      query.limit(100); // Get more polls to analyze tags
      
      const results = await query.find();
      const tagCounts = {};
      
      results.forEach(poll => {
        const tags = poll.get('tags') || [];
        tags.forEach(tag => {
          if (tagCounts[tag]) {
            tagCounts[tag].count++;
            tagCounts[tag].totalVotes += poll.get('totalVotes') || 0;
          } else {
            tagCounts[tag] = {
              name: tag,
              count: 1,
              totalVotes: poll.get('totalVotes') || 0
            };
          }
        });
      });
      
      // Sort by engagement (count * average votes)
      const sortedTags = Object.values(tagCounts)
        .map(tag => ({
          ...tag,
          trend: this.calculateTagTrend(tag, timeframe)
        }))
        .sort((a, b) => (b.count * b.totalVotes) - (a.count * a.totalVotes))
        .slice(0, limit);
      
      return sortedTags;
    } catch (error) {
      console.error('Error fetching trending tags:', error);
      return [];
    }
  },

  // Get hot topics (categories with high activity)
  async getHotTopics(limit = 3) {
    try {
      const query = new Parse.Query('Poll');
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      query.greaterThan('createdAt', oneDayAgo);
      query.equalTo('status', POLL_STATUS.ACTIVE);
      query.exists('category');
      query.limit(100);
      
      const results = await query.find();
      const categoryStats = {};
      
      results.forEach(poll => {
        const category = poll.get('category');
        if (category) {
          if (categoryStats[category]) {
            categoryStats[category].polls++;
            categoryStats[category].participants += poll.get('totalVotes') || 0;
            categoryStats[category].totalEngagement += (poll.get('totalVotes') || 0) + 
              (poll.get('likeCount') || 0) + (poll.get('commentCount') || 0);
          } else {
            categoryStats[category] = {
              title: this.formatCategoryTitle(category),
              description: this.getCategoryDescription(category),
              polls: 1,
              participants: poll.get('totalVotes') || 0,
              totalEngagement: (poll.get('totalVotes') || 0) + 
                (poll.get('likeCount') || 0) + (poll.get('commentCount') || 0)
            };
          }
        }
      });
      
      return Object.values(categoryStats)
        .sort((a, b) => b.totalEngagement - a.totalEngagement)
        .slice(0, limit);
    } catch (error) {
      console.error('Error fetching hot topics:', error);
      return [];
    }
  },

  // Get community stats
  async getCommunityStats() {
    try {
      const [pollsQuery, usersQuery, votesQuery] = [
        new Parse.Query('Poll'),
        new Parse.Query('_User'),
        new Parse.Query('Vote')
      ];
      
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      // Active polls today
      pollsQuery.greaterThan('createdAt', oneDayAgo);
      pollsQuery.equalTo('status', POLL_STATUS.ACTIVE);
      
      // Active users (users who voted today)
      votesQuery.greaterThan('createdAt', oneDayAgo);
      
      const [pollsToday, votesToday] = await Promise.all([
        pollsQuery.count(),
        votesQuery.count()
      ]);
      
      // Get total active users (approximate)
      const totalUsersQuery = new Parse.Query('_User');
      const totalUsers = await totalUsersQuery.count();
      
      // Calculate total votes from all polls
      const allPollsQuery = new Parse.Query('Poll');
      allPollsQuery.equalTo('status', POLL_STATUS.ACTIVE);
      const allPolls = await allPollsQuery.find();
      const totalVotes = allPolls.reduce((sum, poll) => sum + (poll.get('totalVotes') || 0), 0);
      
      return {
        activeUsers: Math.min(totalUsers, Math.floor(totalUsers * 0.1)), // Estimate 10% daily active
        pollsToday: pollsToday,
        totalVotes: totalVotes,
        countries: 156 // This would come from user location data
      };
    } catch (error) {
      console.error('Error fetching community stats:', error);
      return {
        activeUsers: 0,
        pollsToday: 0,
        totalVotes: 0,
        countries: 0
      };
    }
  },

  // Helper functions
  calculateTrendPercentage(poll) {
    const now = new Date();
    const createdAt = poll.get('createdAt');
    const ageInHours = (now - createdAt) / (1000 * 60 * 60);
    
    const votes = poll.get('totalVotes') || 0;
    const likes = poll.get('likeCount') || 0;
    const comments = poll.get('commentCount') || 0;
    
    // Simple trending calculation
    const engagement = votes + likes * 2 + comments * 3;
    const velocity = ageInHours > 0 ? engagement / ageInHours : engagement;
    
    // Convert to percentage increase (mock calculation)
    return `+${Math.min(99, Math.round(velocity * 10))}%`;
  },

  calculateTagTrend(tag, timeframe) {
    // Mock trend calculation - in real app this would compare with previous period
    const basePercentage = Math.floor(Math.random() * 30) + 5;
    return `+${basePercentage}%`;
  },

  formatCategoryTitle(category) {
    return category.charAt(0).toUpperCase() + category.slice(1).replace('-', ' ');
  },

  getCategoryDescription(category) {
    const descriptions = {
      technology: 'Discussing the latest in tech, AI, and innovation.',
      business: 'Exploring entrepreneurship, markets, and business strategy.',
      entertainment: 'Movies, music, games, and pop culture discussions.',
      sports: 'Athletic competitions, teams, and sporting events.',
      politics: 'Political discussions, policies, and current events.',
      education: 'Learning, teaching methods, and educational topics.',
      health: 'Wellness, fitness, and health-related discussions.',
      lifestyle: 'Daily life, hobbies, and personal interests.',
      general: 'General discussions and miscellaneous topics.'
    };
    
    return descriptions[category] || 'Community discussions and polls.';
  },

  formatTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    return `${Math.floor(diffInSeconds / 86400)}d`;
  }
};

// Comment Service
export const CommentService = {
  // Get comments for a poll
  async getComments(pollId) {
    try {
      const Comment = Parse.Object.extend('Comment');
      const query = new Parse.Query(Comment);
      query.equalTo('poll', { __type: 'Pointer', className: 'Poll', objectId: pollId });
      query.include(['author']);
      query.ascending('createdAt');
      
      const comments = await query.find();
      return this.formatComments(comments);
    } catch (error) {
      console.error('Error fetching comments:', error);
      return [];
    }
  },
  
  // Add a new comment
  async addComment(pollId, content, user) {
    if (!user) throw new Error('Authentication required');
    
    const Comment = Parse.Object.extend('Comment');
    const comment = new Comment();
    comment.set('poll', { __type: 'Pointer', className: 'Poll', objectId: pollId });
    comment.set('author', user);
    comment.set('content', content);
    comment.set('upvotes', 0);
    comment.set('downvotes', 0);
    comment.set('userReactions', {});
    comment.set('replies', []);
    
    await comment.save();
    
    // Update poll comment count
    const poll = await new Parse.Query('Poll').get(pollId);
    poll.increment('commentCount');
    await poll.save();
    
    return this.formatComment(comment);
  },
  
  // Add a reply to a comment
  async addReply(pollId, parentId, content, user) {
    if (!user) throw new Error('Authentication required');
    
    const Comment = Parse.Object.extend('Comment');
    const reply = new Comment();
    reply.set('poll', { __type: 'Pointer', className: 'Poll', objectId: pollId });
    reply.set('parent', { __type: 'Pointer', className: 'Comment', objectId: parentId });
    reply.set('author', user);
    reply.set('content', content);
    reply.set('upvotes', 0);
    reply.set('downvotes', 0);
    reply.set('userReactions', {});
    
    await reply.save();
    
    // Update parent comment
    const parentComment = await new Parse.Query(Comment).get(parentId);
    const replies = parentComment.get('replies') || [];
    replies.push(this.formatComment(reply));
    parentComment.set('replies', replies);
    await parentComment.save();
    
    return this.formatComment(reply);
  },
  
  // React to a comment (upvote/downvote)
  async reactToComment(commentId, reactionType, user) {
    if (!user) throw new Error('Authentication required');
    
    const Comment = Parse.Object.extend('Comment');
    const comment = await new Parse.Query(Comment).get(commentId);
    
    const userId = user.id;
    const userReactions = comment.get('userReactions') || {};
    const previousReaction = userReactions[userId];
    
    // Remove previous reaction if exists
    if (previousReaction) {
      if (previousReaction === 'upvote') {
        comment.increment('upvotes', -1);
      } else if (previousReaction === 'downvote') {
        comment.increment('downvotes', -1);
      }
    }
    
    // Add new reaction if different from previous
    if (!previousReaction || previousReaction !== reactionType) {
      if (reactionType === 'upvote') {
        comment.increment('upvotes');
        userReactions[userId] = 'upvote';
      } else if (reactionType === 'downvote') {
        comment.increment('downvotes');
        userReactions[userId] = 'downvote';
      }
    } else {
      // If same reaction, remove it (toggle)
      delete userReactions[userId];
    }
    
    comment.set('userReactions', userReactions);
    await comment.save();
    
    return this.formatComment(comment);
  },
  
  // Delete a comment (soft delete)
  async deleteComment(commentId, user) {
    if (!user) throw new Error('Authentication required');
    
    const Comment = Parse.Object.extend('Comment');
    const comment = await new Parse.Query(Comment).get(commentId);
    
    // Check if user has permission to delete (author or admin)
    const isAuthor = comment.get('author')?.id === user.id;
    const isAdmin = user.get('role') === 'admin';
    
    if (!isAuthor && !isAdmin) {
      throw new Error('You do not have permission to delete this comment');
    }
    
    // Implement soft deletion
    comment.set('isDeleted', true);
    comment.set('content', '[Comment deleted]');
    
    // Keep the structure intact for thread continuity
    // but remove personal information
    comment.set('originalContent', comment.get('content')); // Store original for potential admin recovery
    
    await comment.save();
    
    return this.formatComment(comment);
  },
  
  // Format comments for frontend
  formatComments(comments) {
    // Create a map of comments by ID
    const commentMap = {};
    const rootComments = [];
    
    // First pass: format all comments and add to map
    comments.forEach(comment => {
      const formatted = this.formatComment(comment);
      commentMap[formatted.id] = formatted;
      
      // Check if it's a root comment or reply
      const parentId = comment.get('parent')?.id;
      if (!parentId) {
        rootComments.push(formatted);
      }
    });
    
    // Second pass: organize replies
    comments.forEach(comment => {
      const parentId = comment.get('parent')?.id;
      if (parentId && commentMap[parentId]) {
        const formatted = commentMap[comment.id];
        if (!commentMap[parentId].replies) {
          commentMap[parentId].replies = [];
        }
        commentMap[parentId].replies.push(formatted);
      }
    });
    
    return rootComments;
  },
  
  // Format a single comment
  formatComment(comment) {
    return {
      id: comment.id,
      author: comment.get('author')?.get('username') || 'Anonymous',
      authorId: comment.get('author')?.id,
      content: comment.get('content'),
      createdAt: comment.get('createdAt'),
      updatedAt: comment.get('updatedAt'),
      upvotes: comment.get('upvotes') || 0,
      downvotes: comment.get('downvotes') || 0,
      userReactions: comment.get('userReactions') || {},
      replies: comment.get('replies') || [],
      edited: comment.get('updatedAt') > comment.get('createdAt'),
      isDeleted: comment.get('isDeleted') || false
    };
  }
};

// Search Service
export const SearchService = {
  // Search polls by query
  async searchPolls({ query = '', filters = {}, page = 0, limit = 10, user = null }) {
    try {
      const Poll = Parse.Object.extend('Poll');
      const mainQuery = new Parse.Query(Poll);
      
      // Text search (title, description, tags)
      if (query) {
        const titleQuery = new Parse.Query(Poll);
        titleQuery.matches('title', query, 'i');
        
        const descriptionQuery = new Parse.Query(Poll);
        descriptionQuery.matches('description', query, 'i');
        
        const tagQuery = new Parse.Query(Poll);
        tagQuery.equalTo('tags', query.toLowerCase());
        
        mainQuery._orQuery([titleQuery, descriptionQuery, tagQuery]);
      }
      
      // Apply filters
      if (filters.category) {
        mainQuery.equalTo('category', filters.category);
      }
      
      if (filters.tags && filters.tags.length > 0) {
        mainQuery.containedIn('tags', filters.tags);
      }
      
      // Time filter
      if (filters.timeframe) {
        const now = new Date();
        let startTime;
        
        switch (filters.timeframe) {
          case 'today':
            startTime = new Date(now.setHours(0, 0, 0, 0));
            break;
          case 'week':
            startTime = new Date(now.setDate(now.getDate() - 7));
            break;
          case 'month':
            startTime = new Date(now.setMonth(now.getMonth() - 1));
            break;
          case 'year':
            startTime = new Date(now.setFullYear(now.getFullYear() - 1));
            break;
          default:
            startTime = null;
        }
        
        if (startTime) {
          mainQuery.greaterThan('createdAt', startTime);
        }
      }
      
      // Location filter (if available)
      if (filters.location) {
        // For simple implementation, just match location string
        mainQuery.equalTo('location', filters.location);
        
        // For geo queries (more advanced):
        // const geoPoint = new Parse.GeoPoint(filters.location.latitude, filters.location.longitude);
        // mainQuery.withinMiles('geoLocation', geoPoint, filters.location.radius || 10);
      }
      
      // Only show active polls
      mainQuery.equalTo('status', POLL_STATUS.ACTIVE);
      
      // Include author data
      mainQuery.include(['author']);
      
      // Pagination
      mainQuery.limit(limit);
      mainQuery.skip(page * limit);
      
      // Sort by relevance if searching, otherwise by date
      if (query) {
        // In a real app, you'd use a more sophisticated relevance algorithm
        mainQuery.descending('trendingScore');
      } else {
        mainQuery.descending('createdAt');
      }
      
      const results = await mainQuery.find();
      return results.map(poll => PollService.formatPoll(poll, user));
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  },
  
  // Get search suggestions (typeahead)
  async getSearchSuggestions(query) {
    try {
      if (!query || query.length < 2) return [];
      
      // Get tag suggestions
      const tagQuery = new Parse.Query('_TagCache'); // Hypothetical class that stores popular tags
      tagQuery.startsWith('tag', query.toLowerCase());
      tagQuery.limit(5);
      tagQuery.descending('count');
      
      // Get title suggestions
      const titleQuery = new Parse.Query('Poll');
      titleQuery.matches('title', `^${query}`, 'i');
      titleQuery.limit(5);
      titleQuery.descending('viewCount');
      
      const [tags, titles] = await Promise.all([
        tagQuery.find().catch(() => []),
        titleQuery.find()
      ]);
      
      // Format suggestions
      const tagSuggestions = tags.map(tag => ({
        type: 'tag',
        text: tag.get('tag'),
        count: tag.get('count')
      }));
      
      const titleSuggestions = titles.map(poll => ({
        type: 'poll',
        text: poll.get('title'),
        id: poll.id
      }));
      
      // Combine and limit results
      return [...tagSuggestions, ...titleSuggestions].slice(0, 10);
    } catch (error) {
      console.error('Suggestion error:', error);
      return [];
    }
  },
  
  // Get personalized recommendations
  async getPersonalizedRecommendations(user, limit = 10) {
    if (!user) return this.getPopularPolls(limit);
    
    try {
      // Get user activity
      const voteQuery = new Parse.Query('Vote');
      voteQuery.equalTo('user', user);
      voteQuery.include('poll');
      voteQuery.limit(100);
      voteQuery.descending('createdAt');
      
      const votes = await voteQuery.find();
      
      // Extract categories and tags from user's voted polls
      const userInterests = {
        categories: {},
        tags: {}
      };
      
      votes.forEach(vote => {
        const poll = vote.get('poll');
        if (!poll) return;
        
        // Track categories
        const category = poll.get('category');
        if (category) {
          userInterests.categories[category] = (userInterests.categories[category] || 0) + 1;
        }
        
        // Track tags
        const tags = poll.get('tags') || [];
        tags.forEach(tag => {
          userInterests.tags[tag] = (userInterests.tags[tag] || 0) + 1;
        });
      });
      
      // Get top interests
      const topCategories = Object.entries(userInterests.categories)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([category]) => category);
      
      const topTags = Object.entries(userInterests.tags)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([tag]) => tag);
      
      // Query for recommended polls
      const categoryQuery = new Parse.Query('Poll');
      categoryQuery.containedIn('category', topCategories);
      
      const tagQuery = new Parse.Query('Poll');
      tagQuery.containedIn('tags', topTags);
      
      const query = Parse.Query.or(categoryQuery, tagQuery);
      
      // Don't recommend polls the user has already voted on
      const votedPollIds = votes.map(vote => vote.get('poll')?.id).filter(Boolean);
      if (votedPollIds.length > 0) {
        query.notContainedIn('objectId', votedPollIds);
      }
      
      query.equalTo('status', POLL_STATUS.ACTIVE);
      query.include(['author']);
      query.limit(limit);
      query.descending('trendingScore');
      
      const results = await query.find();
      return results.map(poll => PollService.formatPoll(poll, user));
    } catch (error) {
      console.error('Recommendation error:', error);
      return this.getPopularPolls(limit);
    }
  },
  
  // Fallback to popular polls if personalization fails
  async getPopularPolls(limit = 10) {
    try {
      const query = new Parse.Query('Poll');
      query.equalTo('status', POLL_STATUS.ACTIVE);
      query.descending('trendingScore');
      query.greaterThan('trendingScore', 0);
      query.include(['author']);
      query.limit(limit);
      
      const results = await query.find();
      return results.map(poll => PollService.formatPoll(poll));
    } catch (error) {
      console.error('Popular polls error:', error);
      return [];
    }
  }
};

// User Stats Service
export const UserStatsService = {
  // Get user stats for dashboard
  async getUserStats(user) {
    if (!user) return null;
    
    try {
      // Get user's polls
      const pollQuery = new Parse.Query('Poll');
      pollQuery.equalTo('author', user);
      const pollCount = await pollQuery.count();
      
      // Get poll count change (last 7 days)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      pollQuery.greaterThan('createdAt', weekAgo);
      const newPollCount = await pollQuery.count();
      
      // Get total votes on user's polls
      const userPollsQuery = new Parse.Query('Poll');
      userPollsQuery.equalTo('author', user);
      const userPolls = await userPollsQuery.find();
      const totalVotes = userPolls.reduce((sum, poll) => sum + (poll.get('totalVotes') || 0), 0);
      
      // Get vote count change
      const voteQuery = new Parse.Query('Vote');
      voteQuery.containedIn('poll', userPolls);
      voteQuery.greaterThan('createdAt', weekAgo);
      const newVotes = await voteQuery.count();
      
      // Get follower count
      const followerQuery = new Parse.Query('Follow');
      followerQuery.equalTo('following', user);
      const followerCount = await followerQuery.count();
      
      // Get new follower count
      followerQuery.greaterThan('createdAt', weekAgo);
      const newFollowerCount = await followerQuery.count();
      
      // Calculate engagement rate
      const engagementRate = userPolls.length > 0
        ? Math.round((totalVotes / userPolls.length) * 100) / 100
        : 0;
      
      // Calculate engagement change
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);
      const oldVoteQuery = new Parse.Query('Vote');
      oldVoteQuery.containedIn('poll', userPolls);
      oldVoteQuery.lessThan('createdAt', weekAgo);
      oldVoteQuery.greaterThan('createdAt', monthAgo);
      const oldVotes = await oldVoteQuery.count();
      
      const oldEngagementRate = userPolls.length > 0
        ? Math.round((oldVotes / userPolls.length) * 100) / 100
        : 0;
      
      const engagementChange = oldEngagementRate > 0
        ? Math.round(((engagementRate - oldEngagementRate) / oldEngagementRate) * 100)
        : 0;
      
      return {
        polls: {
          count: pollCount,
          change: `+${newPollCount}`
        },
        votes: {
          count: totalVotes,
          change: `+${newVotes}`
        },
        followers: {
          count: followerCount,
          change: `+${newFollowerCount}`
        },
        engagement: {
          rate: `${engagementRate}%`,
          change: `${engagementChange >= 0 ? '+' : ''}${engagementChange}%`
        }
      };
    } catch (error) {
      console.error('Error fetching user stats:', error);
      return {
        polls: { count: 0, change: '+0' },
        votes: { count: 0, change: '+0' },
        followers: { count: 0, change: '+0' },
        engagement: { rate: '0%', change: '+0%' }
      };
    }
  }
};

const services = {
  PollService,
  UserService,
  LiveQueryService,
  TrendingService,
  CommentService,
  SearchService,
  UserStatsService,
  
  // QR Code Service
  QRCodeService: {
    // Generate QR code data URL for a poll
    generatePollQRCode(pollId, baseUrl = window.location.origin) {
      const pollUrl = `${baseUrl}/poll/${pollId}`;
      return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pollUrl)}`;
    }
  },
  
  // Email Service
  EmailService: {
    // Send email invitation for a poll
    async sendPollInvitation(pollId, pollTitle, recipientEmails, senderName, message) {
      try {
        // In a real implementation, this would use Resend API or another email service
        // For now, we'll simulate the API call
        console.log('Sending email invitations to:', recipientEmails);
        
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Return success response
        return {
          success: true,
          message: `Invitations sent to ${recipientEmails.length} recipients`
        };
      } catch (error) {
        console.error('Error sending email invitations:', error);
        throw new Error('Failed to send email invitations');
      }
    },
    
    // Get poll invitation template
    getPollInvitationTemplate(pollId, pollTitle, senderName, message, baseUrl = window.location.origin) {
      const pollUrl = `${baseUrl}/poll/${pollId}`;
      
      return {
        subject: `${senderName} invites you to vote on "${pollTitle}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(to right, #4f46e5, #7c3aed); padding: 20px; color: white; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0;">You've been invited to vote</h1>
            </div>
            <div style="padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <p style="font-size: 16px; color: #374151;"><strong>${senderName}</strong> has invited you to vote on a poll:</p>
              <h2 style="color: #111827; margin-bottom: 20px;">${pollTitle}</h2>
              
              ${message ? `<p style="color: #4b5563; font-style: italic; padding: 10px; background-color: #f3f4f6; border-radius: 4px;">"${message}"</p>` : ''}
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${pollUrl}" style="background: linear-gradient(to right, #4f46e5, #7c3aed); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Vote Now</a>
              </div>
              
              <p style="color: #6b7280; font-size: 14px;">If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="color: #4f46e5; word-break: break-all;">${pollUrl}</p>
            </div>
            <div style="text-align: center; padding: 20px; color: #6b7280; font-size: 12px;">
              <p>This invitation was sent via VoteFlow</p>
            </div>
          </div>
        `
      };
    }
  },
  
  // Export Service
  ExportService: {
    // Export poll data to CSV
    exportToCSV(poll) {
      try {
        // Create CSV content
        let csvContent = 'data:text/csv;charset=utf-8,';
        
        // Add poll metadata
        csvContent += `"Poll Title","${poll.title.replace(/"/g, '""')}"\n`;
        csvContent += `"Author","${poll.author.replace(/"/g, '""')}"\n`;
        csvContent += `"Created","${new Date(poll.createdAt).toLocaleString()}"\n`;
        csvContent += `"Total Votes","${poll.totalVotes}"\n\n`;
        
        // Add choices and votes
        csvContent += '"Choice","Votes","Percentage"\n';
        
        const choices = poll.choices || [];
        choices.forEach(choice => {
          const percentage = poll.totalVotes > 0
            ? ((choice.votes / poll.totalVotes) * 100).toFixed(2)
            : '0.00';
          
          csvContent += `"${choice.text.replace(/"/g, '""')}","${choice.votes}","${percentage}%"\n`;
        });
        
        // Create download link
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `poll-${poll.id}-results.csv`);
        document.body.appendChild(link);
        
        // Trigger download
        link.click();
        document.body.removeChild(link);
        
        return { success: true };
      } catch (error) {
        console.error('Error exporting to CSV:', error);
        throw new Error('Failed to export poll data to CSV');
      }
    },
    
    // Export poll data to PDF
    async exportToPDF(poll) {
      try {
        // In a real implementation, this would use a PDF generation library
        // For now, we'll create a simple HTML document and print it
        
        // Create a new window with poll data
        const printWindow = window.open('', '_blank');
        
        if (!printWindow) {
          throw new Error('Pop-up blocked. Please allow pop-ups for this site.');
        }
        
        // Calculate percentages for chart
        const choices = poll.choices || [];
        const totalVotes = poll.totalVotes || 0;
        
        const chartData = choices.map(choice => {
          const percentage = totalVotes > 0
            ? ((choice.votes / totalVotes) * 100).toFixed(2)
            : '0.00';
          
          return {
            text: choice.text,
            votes: choice.votes,
            percentage
          };
        });
        
        // Generate HTML content
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Poll Results: ${poll.title}</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
              }
              h1 {
                color: #4f46e5;
                border-bottom: 2px solid #e5e7eb;
                padding-bottom: 10px;
              }
              .meta {
                color: #6b7280;
                margin-bottom: 20px;
              }
              .chart {
                margin: 30px 0;
              }
              .bar {
                height: 30px;
                margin: 10px 0;
                background: linear-gradient(to right, #4f46e5, #7c3aed);
                border-radius: 4px;
              }
              .choice {
                display: flex;
                justify-content: space-between;
                margin-bottom: 5px;
              }
              .footer {
                margin-top: 50px;
                text-align: center;
                font-size: 12px;
                color: #6b7280;
              }
              @media print {
                body {
                  print-color-adjust: exact;
                  -webkit-print-color-adjust: exact;
                }
              }
            </style>
          </head>
          <body>
            <h1>${poll.title}</h1>
            <div class="meta">
              <p>Created by: ${poll.author}</p>
              <p>Date: ${new Date(poll.createdAt).toLocaleString()}</p>
              <p>Total votes: ${totalVotes}</p>
            </div>
            
            <h2>Results</h2>
            <div class="chart">
              ${chartData.map(item => `
                <div class="choice">
                  <span>${item.text}</span>
                  <span>${item.votes} votes (${item.percentage}%)</span>
                </div>
                <div class="bar" style="width: ${item.percentage}%"></div>
              `).join('')}
            </div>
            
            <div class="footer">
              <p>Generated by VoteFlow on ${new Date().toLocaleString()}</p>
            </div>
          </body>
          </html>
        `);
        
        // Trigger print dialog
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 500);
        
        return { success: true };
      } catch (error) {
        console.error('Error exporting to PDF:', error);
        throw new Error('Failed to export poll data to PDF');
      }
    }
  }
};
export default services;