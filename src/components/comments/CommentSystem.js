import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiMessageCircle, 
  FiThumbsUp, 
  FiThumbsDown, 
  FiCornerUpLeft, 
  FiMoreHorizontal,
  FiFlag,
  FiEdit3,
  FiTrash2,
  FiSend,
  FiChevronDown,
  FiChevronRight,
  FiX
} from 'react-icons/fi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import services from '../../services/parseService';
import { formatTimeAgo, formatNumber } from '../../utils/helpers';
import { useToast } from '../common/Toast';

const { CommentService } = services;
const CommentItem = ({ comment, pollId, depth = 0, onReply, onReact, onDelete }) => {
  const { user } = useAuth();
  const [isExpanded, setIsExpanded] = useState(depth < 2);
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const hasReplies = comment.replies && comment.replies.length > 0;
  const isAuthor = user?.id === comment.authorId;
  const userReaction = comment.userReactions?.[user?.id];
  const isDeleted = comment.isDeleted;

  const handleReply = async () => {
    if (!replyText.trim() || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setShowReplyForm(false);
    } catch (error) {
      console.error('Reply error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReaction = async (type) => {
    if (!user) return;
    await onReact(comment.id, type);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${depth > 0 ? 'ml-8 border-l-2 border-slate-100 pl-4' : ''}`}
    >
      <div className="flex space-x-3 py-3">
        {/* Avatar */}
        <div className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-white font-medium text-xs">
            {comment.author?.charAt(0).toUpperCase() || 'A'}
          </span>
        </div>

        {/* Comment Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <span className="font-medium text-slate-900 text-sm">{comment.author}</span>
            <span className="text-xs text-slate-500">{formatTimeAgo(comment.createdAt)}</span>
            {comment.edited && (
              <span className="text-xs text-slate-400">(edited)</span>
            )}
          </div>

          <div className="text-slate-700 text-sm leading-relaxed mb-2 break-words">
            {isDeleted ? (
              <span className="italic text-slate-400">This comment has been deleted</span>
            ) : (
              comment.content
            )}
          </div>

          {/* Actions */}
          {!isDeleted && (
            <div className="flex items-center space-x-4 text-xs">
              <div className="flex items-center space-x-1">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleReaction('upvote')}
                  className={`flex items-center space-x-1 px-2 py-1 rounded transition-colors ${
                    userReaction === 'upvote'
                      ? 'text-green-600 bg-green-50'
                      : 'text-slate-500 hover:text-green-600 hover:bg-green-50'
                  }`}
                >
                  <FiThumbsUp className="w-3 h-3" />
                  <span>{comment.upvotes || 0}</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleReaction('downvote')}
                  className={`flex items-center space-x-1 px-2 py-1 rounded transition-colors ${
                    userReaction === 'downvote'
                      ? 'text-red-600 bg-red-50'
                      : 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                  }`}
                >
                  <FiThumbsDown className="w-3 h-3" />
                  <span>{comment.downvotes || 0}</span>
                </motion.button>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowReplyForm(!showReplyForm)}
                className="flex items-center space-x-1 text-slate-500 hover:text-indigo-600 transition-colors"
              >
                <FiCornerUpLeft className="w-3 h-3" />
                <span>Reply</span>
              </motion.button>

              {hasReplies && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsExpanded(!isExpanded)}
                  className={`flex items-center space-x-1 transition-colors ${
                    isExpanded
                      ? 'text-indigo-600 bg-indigo-50'
                      : 'text-slate-500 hover:text-slate-700'
                  } px-2 py-1 rounded`}
                >
                  {isExpanded ? <FiChevronDown className="w-3 h-3" /> : <FiChevronRight className="w-3 h-3" />}
                  <span>{comment.replies.length} replies</span>
                </motion.button>
              )}

              <div className="relative">
                <button
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                  onClick={() => setShowOptions(!showOptions)}
                >
                  <FiMoreHorizontal className="w-3 h-3" />
                </button>
                
                {/* Options dropdown */}
                {showOptions && (
                  <div className="absolute right-0 mt-1 bg-white rounded-md shadow-lg border border-slate-200 z-10 py-1 min-w-[120px]">
                    {isAuthor && (
                      <button
                        onClick={() => {
                          setShowOptions(false);
                          onDelete(comment.id);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center space-x-2"
                      >
                        <FiTrash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowOptions(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 flex items-center space-x-2"
                    >
                      <FiFlag className="w-3 h-3" />
                      <span>Report</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reply Form */}
          <AnimatePresence>
            {showReplyForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 pt-3 border-t border-slate-100"
              >
                <div className="flex space-x-2">
                  <div className="w-6 h-6 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-medium text-xs">
                      {user?.get('username')?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div className="flex-1">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                      rows={2}
                      maxLength={500}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-slate-500">{replyText.length}/500</span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setShowReplyForm(false)}
                          className="px-3 py-1 text-xs text-slate-600 hover:text-slate-800 transition-colors"
                        >
                          Cancel
                        </button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={handleReply}
                          disabled={!replyText.trim() || isSubmitting}
                          className="flex items-center space-x-1 px-3 py-1 bg-indigo-600 text-white rounded text-xs hover:bg-indigo-700 transition-colors disabled:opacity-50"
                        >
                          <FiSend className="w-3 h-3" />
                          <span>{isSubmitting ? 'Sending...' : 'Reply'}</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Nested Replies */}
      <AnimatePresence>
        {hasReplies && isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                pollId={pollId}
                depth={depth + 1}
                onReply={onReply}
                onReact={onReact}
                onDelete={onDelete}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const CommentSystem = ({ pollId, isOpen, onClose }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { success, error: showError } = useToast();
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [liveSubscription, setLiveSubscription] = useState(null);

  // Fetch comments
  const { data: comments = [], isLoading, refetch } = useQuery({
    queryKey: ['comments', pollId],
    queryFn: () => CommentService.getComments(pollId),
    enabled: isOpen,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
  
  // Set up LiveQuery subscription for real-time updates
  useEffect(() => {
    if (!isOpen || !pollId) return;
    
    const setupLiveQuery = async () => {
      try {
        const subscription = await services.LiveQueryService.subscribeToComments(
          pollId,
          (updatedComment) => {
            queryClient.invalidateQueries(['comments', pollId]);
          }
        );
        
        setLiveSubscription(subscription);
      } catch (error) {
        console.error('LiveQuery error:', error);
      }
    };
    
    setupLiveQuery();
    
    return () => {
      if (liveSubscription) {
        liveSubscription.unsubscribe();
      }
    };
  }, [isOpen, pollId, queryClient, liveSubscription]);

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async (content) => {
      if (!user) throw new Error('Authentication required');
      return await CommentService.addComment(pollId, content, user);
    },
    onSuccess: () => {
      success('Comment added successfully!');
      setNewComment('');
      queryClient.invalidateQueries(['comments', pollId]);
    },
    onError: (error) => {
      showError(error.message || 'Failed to add comment');
    }
  });

  // Reply mutation
  const replyMutation = useMutation({
    mutationFn: async ({ parentId, content }) => {
      if (!user) throw new Error('Authentication required');
      return await CommentService.addReply(pollId, parentId, content, user);
    },
    onSuccess: () => {
      success('Reply added successfully!');
      queryClient.invalidateQueries(['comments', pollId]);
    },
    onError: (error) => {
      showError(error.message || 'Failed to add reply');
    }
  });

  // React to comment mutation
  const reactMutation = useMutation({
    mutationFn: async ({ commentId, reactionType }) => {
      if (!user) throw new Error('Authentication required');
      return await CommentService.reactToComment(commentId, reactionType, user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', pollId]);
    },
    onError: (error) => {
      showError(error.message || 'Failed to react to comment');
    }
  });
  
  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId) => {
      if (!user) throw new Error('Authentication required');
      return await CommentService.deleteComment(commentId, user);
    },
    onSuccess: () => {
      success('Comment deleted successfully!');
      queryClient.invalidateQueries(['comments', pollId]);
    },
    onError: (error) => {
      showError(error.message || 'Failed to delete comment');
    }
  });

  const handleAddComment = async () => {
    if (!newComment.trim() || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      await addCommentMutation.mutateAsync(newComment.trim());
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId, content) => {
    await replyMutation.mutateAsync({ parentId, content });
  };

  const handleReact = async (commentId, reactionType) => {
    await reactMutation.mutateAsync({ commentId, reactionType });
  };
  
  const handleDelete = async (commentId) => {
    if (window.confirm('Are you sure you want to delete this comment?')) {
      await deleteCommentMutation.mutateAsync(commentId);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          className="bg-white w-full sm:max-w-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-200">
            <div className="flex items-center space-x-2">
              <FiMessageCircle className="w-5 h-5 text-slate-600" />
              <h3 className="text-lg font-semibold text-slate-900">
                Comments ({comments.length})
              </h3>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto p-4">
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, index) => (
                  <div key={index} className="flex space-x-3 animate-pulse">
                    <div className="w-8 h-8 bg-slate-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-slate-200 rounded w-1/4 mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : comments.length > 0 ? (
              <div className="space-y-2">
                {comments.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    pollId={pollId}
                    onReply={handleReply}
                    onReact={handleReact}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FiMessageCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-slate-900 mb-2">No comments yet</h4>
                <p className="text-slate-600">Be the first to share your thoughts!</p>
              </div>
            )}
          </div>

          {/* Add Comment Form */}
          {user && (
            <div className="border-t border-slate-200 p-4">
              <div className="flex space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-medium text-xs">
                    {user.get('username')?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="flex-1">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your thoughts..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                    rows={3}
                    maxLength={1000}
                  />
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-500">{newComment.length}/1000</span>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || isSubmitting}
                      className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <FiSend className="w-4 h-4" />
                      <span>{isSubmitting ? 'Posting...' : 'Post Comment'}</span>
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!user && (
            <div className="border-t border-slate-200 p-4 text-center">
              <p className="text-slate-600 mb-3">Sign in to join the conversation</p>
              <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                Sign In
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CommentSystem;