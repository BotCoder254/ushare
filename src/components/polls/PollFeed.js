import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiHeart,
    FiMessageCircle,
    FiShare2,
    FiMoreHorizontal,
    FiUsers,
    FiClock,
    FiTrendingUp,
    FiEye,
    FiRefreshCw,
    FiFilter,
    FiSearch,
    FiTrash2,
    FiBookmark
} from 'react-icons/fi';
import { FiEdit } from 'react-icons/fi';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { formatTimeAgo, formatNumber, copyToClipboard, getAnonymousId } from '../../utils/helpers';
import { SUCCESS_MESSAGES, ERROR_MESSAGES, VOTE_TYPES } from '../../utils/constants';
import { PollService, LiveQueryService, SearchService, TrendingService } from '../../services/parseService';
import { POLL_STATUS } from '../../utils/constants';
import { useToast, ToastContainer } from '../common/Toast';
import VotingInterface from './VotingInterface';
import CommentSystem from '../comments/CommentSystem';
import QRCodeModal from './QRCodeModal';
import EmailInviteModal from './EmailInviteModal';
import ExportModal from './ExportModal';
import PollEditModal from './PollEditModal';
import { SearchBar, SearchButton, SearchFilters } from '../search';

const PollCard = ({ poll, onVote, onLike, onShare, onComment, onDelete, onBookmark, onEdit, onPublish, style, isVoting = false }) => {
    const { user } = useAuth();
    const [localLikes, setLocalLikes] = useState(poll.likeCount || 0);
    const [isLiked, setIsLiked] = useState(poll.isLiked || false);
    const [isBookmarked, setIsBookmarked] = useState(poll.isBookmarked || false);
    const [showComments, setShowComments] = useState(false);
    const [showMoreMenu, setShowMoreMenu] = useState(false);

    useEffect(() => {
        // Update local state when poll data changes (real-time updates)
        setLocalLikes(poll.likeCount || 0);
        setIsLiked(poll.isLiked || false);
        setIsBookmarked(poll.isBookmarked || false);
    }, [poll]);

    const handleLike = async () => {
        try {
            // Optimistic update
            setIsLiked(!isLiked);
            setLocalLikes(prev => isLiked ? prev - 1 : prev + 1);

            await onLike(poll.id);
        } catch (error) {
            // Revert on error
            setIsLiked(isLiked);
            setLocalLikes(localLikes);
            console.error('Like error:', error);
        }
    };

    const handleCommentClick = () => {
        setShowComments(true);
        onComment(poll.id);
    };
    
    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this poll? This action cannot be undone.')) {
            try {
                await onDelete(poll.id);
                setShowMoreMenu(false);
            } catch (error) {
                console.error('Delete error:', error);
            }
        }
    };
    
    const handleBookmark = async () => {
        try {
            // Optimistic update
            setIsBookmarked(!isBookmarked);
            
            await onBookmark(poll.id);
            setShowMoreMenu(false);
        } catch (error) {
            // Revert on error
            setIsBookmarked(isBookmarked);
            console.error('Bookmark error:', error);
        }
    };

    return (
        <motion.div
            style={style}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            layout
            className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all duration-200 mx-2 my-3 overflow-hidden"
        >
            <div className="p-4 sm:p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start space-x-3 min-w-0 flex-1">
                        <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-medium text-sm">
                                {poll.author?.charAt(0).toUpperCase() || 'A'}
                            </span>
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="font-medium text-slate-900 truncate">{poll.author || 'Anonymous'}</div>
                            <div className="flex items-center space-x-2 text-sm text-slate-600 mt-1 flex-wrap">
                                <div className="flex items-center space-x-1">
                                    <FiClock className="w-3 h-3 flex-shrink-0" />
                                    <span className="whitespace-nowrap">{formatTimeAgo(poll.createdAt)}</span>
                                </div>
                                {poll.trending && (
                                    <>
                                        <span className="text-slate-400">•</span>
                                        <div className="flex items-center space-x-1 text-orange-600">
                                            <FiTrendingUp className="w-3 h-3" />
                                            <span className="text-xs">Trending</span>
                                        </div>
                                    </>
                                )}
                            </div>
                            {poll.tags && poll.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {poll.tags.slice(0, 3).map((tag, index) => (
                                        <span key={index} className="px-2 py-1 bg-slate-100 text-slate-600 rounded-full text-xs">
                                            #{tag}
                                        </span>
                                    ))}
                                    {poll.tags.length > 3 && (
                                        <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-full text-xs">
                                            +{poll.tags.length - 3}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="relative">
                        <button
                            className="p-2 text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0"
                            onClick={() => setShowMoreMenu(!showMoreMenu)}
                        >
                            <FiMoreHorizontal className="w-5 h-5" />
                        </button>
                        
                        {/* More Options Menu */}
                        {showMoreMenu && (
                            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-slate-200 py-2 w-48 z-50">
                                <button
                                    onClick={handleBookmark}
                                    className="flex items-center space-x-2 px-4 py-2 w-full text-left hover:bg-slate-50 transition-colors"
                                >
                                    <FiBookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current text-indigo-600' : ''}`} />
                                    <span>{isBookmarked ? 'Remove Bookmark' : 'Bookmark Poll'}</span>
                                </button>
                                
                                {/* Only show edit/delete options if user is the author */}
                                {user && poll.author && user.id === poll.authorId && (
                                    <>
                                        <button
                                            onClick={onEdit}
                                            className="flex items-center space-x-2 px-4 py-2 w-full text-left hover:bg-slate-50 transition-colors"
                                        >
                                            <FiEdit className="w-4 h-4" />
                                            <span>Edit Poll</span>
                                        </button>
                                        
                                        <button
                                            onClick={handleDelete}
                                            className="flex items-center space-x-2 px-4 py-2 w-full text-left text-red-600 hover:bg-red-50 transition-colors"
                                        >
                                            <FiTrash2 className="w-4 h-4" />
                                            <span>Delete Poll</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div className="mb-4">
                    <h3 className="text-lg sm:text-xl font-semibold text-slate-900 mb-3 leading-tight break-words">
                        {poll.title}
                    </h3>
                    {poll.description && (
                        <p className="text-slate-600 leading-relaxed text-sm sm:text-base break-words mb-3">
                            {poll.description}
                        </p>
                    )}
                    
                    {/* Poll Type Indicator */}
                    <div className="flex items-center space-x-2 text-sm text-slate-500 mb-4">
                        <FiUsers className="w-4 h-4" />
                        <span className="capitalize">
                            {poll.voteType === VOTE_TYPES.MULTIPLE ? 'Multiple choice' : 
                             poll.voteType === VOTE_TYPES.RANKED ? 'Ranked choice' :
                             poll.voteType === VOTE_TYPES.WEIGHTED ? 'Weighted voting' :
                             'Single choice'}
                        </span>
                        {poll.expiresAt && (
                            <>
                                <span className="text-slate-400">•</span>
                                <span className="text-orange-600 font-medium">
                                    {new Date(poll.expiresAt) > new Date() 
                                        ? `Expires ${formatTimeAgo(poll.expiresAt)}`
                                        : 'Expired'
                                    }
                                </span>
                            </>
                        )}
                    </div>
                </div>

                {/* Voting Interface */}
                <div className="mb-6">
                    <VotingInterface
                        poll={{
                            ...poll,
                            voteType: poll.voteType || (poll.allowMultiple ? VOTE_TYPES.MULTIPLE : VOTE_TYPES.SINGLE)
                        }}
                        onVote={async (voteData, voteType) => {
                            try {
                                await onVote(poll.id, voteData, voteType);
                            } catch (error) {
                                console.error('Vote error:', error);
                            }
                        }}
                        isVoting={isVoting}
                        hasVoted={poll.hasVoted}
                        userVotes={poll.userVotes || []}
                        showResults={poll.canShowResults || poll.hasVoted}
                    />
                </div>

                {/* Stats */}
                <div className="flex flex-wrap items-center justify-between text-sm text-slate-600 mb-4 gap-2 py-3 border-t border-slate-100">
                    <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1">
                            <FiUsers className="w-4 h-4 flex-shrink-0" />
                            <span className="font-medium">{formatNumber(poll.totalVotes || 0)} votes</span>
                        </div>
                        <div className="flex items-center space-x-1">
                            <FiMessageCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{formatNumber(poll.commentCount || 0)} comments</span>
                        </div>
                        <div className="flex items-center space-x-1">
                            <FiEye className="w-4 h-4 flex-shrink-0" />
                            <span>{formatNumber(poll.viewCount || 0)} views</span>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div className="flex items-center space-x-1">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleLike}
                            className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${isLiked
                                ? 'text-red-600 bg-red-50 hover:bg-red-100'
                                : 'text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            <FiHeart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                            <span className="text-sm font-medium">{formatNumber(localLikes)}</span>
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleCommentClick}
                            className="flex items-center space-x-2 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
                        >
                            <FiMessageCircle className="w-4 h-4" />
                            <span className="text-sm font-medium">Comment</span>
                            {(poll.commentCount || 0) > 0 && (
                                <span className="bg-indigo-600 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                                    {poll.commentCount}
                                </span>
                            )}
                        </motion.button>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onShare(poll)}
                        className="flex items-center space-x-2 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                        <FiShare2 className="w-4 h-4" />
                        <span className="text-sm font-medium">Share</span>
                    </motion.button>
                </div>
            </div>

            {/* Comments Modal */}
            <CommentSystem 
                pollId={poll.id} 
                isOpen={showComments} 
                onClose={() => setShowComments(false)} 
            />
        </motion.div>
    );
};

// LiveQuery setup for real-time updates
const setupLiveQuery = (queryClient, filter, user) => {
    try {
        const subscription = LiveQueryService.subscribeToPollFeed(filter, user, (poll) => {
            // Handle real-time updates
            queryClient.setQueryData(['polls', filter, user?.id], (oldData) => {
                if (!oldData) return oldData;

                const formattedPoll = PollService.formatPoll(poll, user);

                return {
                    ...oldData,
                    pages: oldData.pages.map(page => {
                        const existingIndex = page.polls.findIndex(p => p.id === formattedPoll.id);

                        if (existingIndex >= 0) {
                            // Update existing poll
                            const newPolls = [...page.polls];
                            newPolls[existingIndex] = formattedPoll;
                            return { ...page, polls: newPolls };
                        } else if (page === oldData.pages[0]) {
                            // Add new poll to first page
                            return { ...page, polls: [formattedPoll, ...page.polls] };
                        }

                        return page;
                    })
                };
            });
        });

        return subscription;
    } catch (error) {
        console.error('Failed to setup LiveQuery:', error);
        return null;
    }
};

const fetchPolls = async ({ pageParam = 0, filter = 'all', user, searchQuery = '', searchFilters = {} }) => {
    try {
        // If search query is present, use SearchService
        if (searchQuery || filter === 'search') {
            const searchResults = await SearchService.searchPolls({
                query: searchQuery,
                filters: searchFilters,
                page: pageParam,
                limit: 10,
                user
            });

            return {
                polls: searchResults,
                nextCursor: searchResults.length === 10 ? pageParam + 1 : null,
                hasNextPage: searchResults.length === 10
            };
        }

        // Otherwise use regular PollService
        const polls = await PollService.getPolls({
            page: pageParam,
            limit: 10,
            filter,
            user
        });

        return {
            polls,
            nextCursor: polls.length === 10 ? pageParam + 1 : null,
            hasNextPage: polls.length === 10
        };
    } catch (error) {
        console.error('Error fetching polls:', error);
        throw error;
    }
};

// Click outside handler for dropdown menus
const useClickOutside = (ref, handler) => {
    useEffect(() => {
        const listener = (event) => {
            if (!ref.current || ref.current.contains(event.target)) {
                return;
            }
            handler(event);
        };
        
        document.addEventListener('mousedown', listener);
        document.addEventListener('touchstart', listener);
        
        return () => {
            document.removeEventListener('mousedown', listener);
            document.removeEventListener('touchstart', listener);
        };
    }, [ref, handler]);
};

const PollFeed = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const { toasts, addToast, removeToast, success, error: showError } = useToast();
    const [filter, setFilter] = useState('all');
    const [liveSubscription, setLiveSubscription] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchFilters, setSearchFilters] = useState({
        timeframe: 'any',
        category: null,
        tags: [],
        location: null
    });
    const [showSearch, setShowSearch] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [popularTags, setPopularTags] = useState([]);
    const [qrCodeModal, setQrCodeModal] = useState({ isOpen: false, pollId: null, pollTitle: '' });
    const [emailModal, setEmailModal] = useState({ isOpen: false, pollId: null, pollTitle: '' });
    const [exportModal, setExportModal] = useState({ isOpen: false, poll: null });
    const [editModal, setEditModal] = useState({ isOpen: false, poll: null });

    // Infinite query for polls
    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        isError,
        error,
        refetch
    } = useInfiniteQuery({
        queryKey: ['polls', filter, user?.id, searchQuery, JSON.stringify(searchFilters)],
        queryFn: ({ pageParam }) => fetchPolls({
            pageParam,
            filter,
            user,
            searchQuery,
            searchFilters
        }),
        getNextPageParam: (lastPage) => lastPage.nextCursor,
        staleTime: 1000 * 60 * 5, // 5 minutes
        cacheTime: 1000 * 60 * 10, // 10 minutes
    });
    
    const publishDraftMutation = useMutation({
        mutationFn: async (pollId) => {
            return await PollService.publishDraft(pollId, user);
        },
        onSuccess: (updatedPoll) => {
            success('Poll published successfully!');
            
            // Update the poll in cache
            queryClient.invalidateQueries(['polls']);
            queryClient.invalidateQueries(['draft-polls']);
        },
        onError: (err) => {
            showError(err.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Publish error:', error);
        }
    });

    // Set up LiveQuery subscription
    useEffect(() => {
        if (liveSubscription && typeof liveSubscription.unsubscribe === 'function') {
            liveSubscription.unsubscribe();
        }

        const subscription = setupLiveQuery(queryClient, filter, user);
        setLiveSubscription(subscription);

        return () => {
            if (subscription && typeof subscription.unsubscribe === 'function') {
                subscription.unsubscribe();
            }
        };
    }, [filter, user, queryClient]);
    
    // Fetch popular tags for filters
    useEffect(() => {
        const fetchPopularTags = async () => {
            try {
                const trendingTags = await TrendingService.getTrendingTags('week', 10);
                setPopularTags(trendingTags.map(tag => tag.name));
            } catch (error) {
                console.error('Error fetching trending tags:', error);
                setPopularTags(['technology', 'politics', 'entertainment', 'sports', 'business']);
            }
        };
        
        fetchPopularTags();
    }, []);

    // Mutations for interactions
    const voteMutation = useMutation({
        mutationFn: async ({ pollId, voteData, voteType }) => {
            return await PollService.vote(
                pollId,
                voteData,
                voteType || VOTE_TYPES.SINGLE,
                user,
                user ? null : getAnonymousId()
            );
        },
        onSuccess: (updatedPoll) => {
            success(SUCCESS_MESSAGES.VOTE_CAST);

            // Update the poll in cache
            queryClient.setQueryData(['polls', filter, user?.id], (oldData) => {
                if (!oldData) return oldData;

                return {
                    ...oldData,
                    pages: oldData.pages.map(page => ({
                        ...page,
                        polls: page.polls.map(p => p.id === updatedPoll.id ? updatedPoll : p)
                    }))
                };
                
                const handlePublish = async (pollId) => {
                    if (!user) return;
                    
                    try {
                        await publishDraftMutation.mutateAsync(pollId);
                    } catch (error) {
                        console.error('Publish failed:', error);
                        throw error;
                    }
                };
            });
        },
        onError: (err) => {
            showError(err.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Vote error:', err);
        }
    });

    const likeMutation = useMutation({
        mutationFn: async (pollId) => {
            return await PollService.toggleLike(pollId, user);
        },
        onSuccess: (result, pollId) => {
            // Optimistically update the cache
            queryClient.setQueryData(['polls', filter, user?.id], (oldData) => {
                if (!oldData) return oldData;

                return {
                    ...oldData,
                    pages: oldData.pages.map(page => ({
                        ...page,
                        polls: page.polls.map(p =>
                            p.id === pollId
                                ? {
                                    ...p,
                                    isLiked: result.isLiked,
                                    likeCount: result.likeCount
                                }
                                : p
                        )
                    }))
                };
            });
        },
        onError: (err) => {
            showError(err.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Like error:', err);
        }
    });
    
    const deleteMutation = useMutation({
        mutationFn: async (pollId) => {
            return await PollService.deletePoll(pollId, user);
        },
        onSuccess: (_, pollId) => {
            success('Poll deleted successfully');
            
            // Remove the poll from cache
            queryClient.setQueryData(['polls', filter, user?.id], (oldData) => {
                if (!oldData) return oldData;
                
                return {
                    ...oldData,
                    pages: oldData.pages.map(page => ({
                        ...page,
                        polls: page.polls.filter(p => p.id !== pollId)
                    }))
                };
            });
        },
        onError: (err) => {
            showError(err.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Delete error:', err);
        }
    });
    
    const bookmarkMutation = useMutation({
        mutationFn: async (pollId) => {
            return await PollService.toggleBookmark(pollId, user);
        },
        onSuccess: (result, pollId) => {
            success(result.isBookmarked ? 'Poll bookmarked' : 'Bookmark removed');
            
            // Update the poll in cache
            queryClient.setQueryData(['polls', filter, user?.id], (oldData) => {
                if (!oldData) return oldData;
                
                return {
                    ...oldData,
                    pages: oldData.pages.map(page => ({
                        ...page,
                        polls: page.polls.map(p =>
                            p.id === pollId
                                ? {
                                    ...p,
                                    isBookmarked: result.isBookmarked
                                }
                                : p
                        )
                    }))
                };
            });
        },
        onError: (err) => {
            showError(err.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Bookmark error:', err);
        }
    });
    
    const updatePollMutation = useMutation({
        mutationFn: async (data) => {
            return await PollService.updatePoll(data.pollId, data.pollData, user);
        },
        onSuccess: (updatedPoll) => {
            success('Poll updated successfully!');
            
            // Update the poll in cache
            queryClient.setQueryData(['polls', filter, user?.id], (oldData) => {
                if (!oldData) return oldData;
                
                return {
                    ...oldData,
                    pages: oldData.pages.map(page => ({
                        ...page,
                        polls: page.polls.map(p =>
                            p.id === updatedPoll.id ? updatedPoll : p
                        )
                    }))
                };
            });
        },
        onError: (err) => {
            showError(err.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Update poll error:', err);
        }
    });

    const handleVote = async (pollId, voteData, voteType = VOTE_TYPES.SINGLE) => {
        if (!user && !getAnonymousId()) return;

        try {
            await voteMutation.mutateAsync({ pollId, voteData, voteType });
        } catch (error) {
            console.error('Vote failed:', error);
            throw error;
        }
    };

    const handleLike = async (pollId) => {
        if (!user) return;

        try {
            await likeMutation.mutateAsync(pollId);
        } catch (error) {
            console.error('Like failed:', error);
            throw error;
        }
    };
    
    const handleDelete = async (pollId) => {
        if (!user) return;
        
        try {
            await deleteMutation.mutateAsync(pollId);
        } catch (error) {
            console.error('Delete failed:', error);
            throw error;
        }
    };
    
    const handleBookmark = async (pollId) => {
        if (!user) return;
        
        try {
            await bookmarkMutation.mutateAsync(pollId);
        } catch (error) {
            console.error('Bookmark failed:', error);
            throw error;
        }
    };
    
    const handleEdit = async (pollId) => {
        if (!user) return;
        
        // Find the poll to edit
        const pollToEdit = allPolls.find(p => p.id === pollId);
        if (!pollToEdit) return;
        
        // Open edit modal
        setEditModal({
            isOpen: true,
            poll: pollToEdit
        });
    };
    
    const handleUpdatePoll = async (pollData) => {
        if (!user) return;
        
        try {
            await updatePollMutation.mutateAsync({
                pollId: pollData.id,
                pollData: pollData
            });
        } catch (error) {
            console.error('Update poll failed:', error);
            throw error;
        }
    };

    const handleShare = async (poll) => {
        // Show sharing options
        const shareOptions = [
            { label: 'Share via QR Code', action: 'qr' },
            { label: 'Share via Email', action: 'email' },
            { label: 'Export Data (CSV/PDF)', action: 'export' },
            { label: 'Copy Link', action: 'copy' }
        ];
        
        // If Web Share API is available, add it as an option
        if (navigator.share) {
            shareOptions.unshift({ label: 'Share', action: 'native' });
        }
        
        // Ask user which sharing method they prefer
        const shareMethod = window.prompt(
            `How would you like to share "${poll.title}"?\n\n` +
            shareOptions.map((option, index) => `${index + 1}. ${option.label}`).join('\n') +
            '\n\nEnter number:',
            '1'
        );
        
        if (!shareMethod) return; // User cancelled
        
        const selectedOption = shareOptions[parseInt(shareMethod) - 1];
        if (!selectedOption) return; // Invalid selection
        
        switch (selectedOption.action) {
            case 'qr':
                // Open QR code modal
                setQrCodeModal({
                    isOpen: true,
                    pollId: poll.id,
                    pollTitle: poll.title
                });
                break;
                
            case 'email':
                // Open email invite modal
                setEmailModal({
                    isOpen: true,
                    pollId: poll.id,
                    pollTitle: poll.title
                });
                break;
                
            case 'export':
                // Open export modal
                setExportModal({
                    isOpen: true,
                    poll: poll
                });
                break;
                
            case 'native':
                // Use Web Share API
                try {
                    const shareUrl = `${window.location.origin}/poll/${poll.id}`;
                    const shareText = `Check out this poll: ${poll.title}`;
                    
                    await navigator.share({
                        title: poll.title,
                        text: shareText,
                        url: shareUrl
                    });
                    success('Poll shared successfully!');
                } catch (err) {
                    if (err.name !== 'AbortError') {
                        showError('Failed to share poll');
                    }
                }
                break;
                
            case 'copy':
                // Copy link to clipboard
                const shareUrl = `${window.location.origin}/poll/${poll.id}`;
                const copied = await copyToClipboard(shareUrl);
                if (copied) {
                    success('Poll link copied to clipboard!');
                } else {
                    showError('Failed to copy link');
                }
                break;
        }
    };

    const handleComment = (pollId) => {
        // This will be handled by the individual PollCard components
        console.log('Open comments for poll:', pollId);
    };

    // Flatten all polls from all pages
    const allPolls = useMemo(() => {
        return data?.pages.flatMap(page => page.polls) || [];
    }, [data]);

    if (isError) {
        return (
            <div className="max-w-2xl mx-auto">
                <div className="text-center py-12">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FiRefreshCw className="w-8 h-8 text-red-600" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-900 mb-2">Failed to load polls</h3>
                    <p className="text-slate-600 mb-4">{error?.message || 'Something went wrong'}</p>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => refetch()}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                        Try Again
                    </motion.button>
                </div>
            </div>
        );
    }

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="max-w-2xl mx-auto">
                {/* Header with Filter Tabs */}
                <div className="sticky top-0 bg-white/80 backdrop-blur-md z-10 pb-4 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-slate-900">Poll Feed</h2>
                        <div className="flex items-center space-x-2">
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => refetch()}
                                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                                disabled={isLoading}
                            >
                                <FiRefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowSearch(!showSearch)}
                                className={`p-2 ${showSearch ? 'text-indigo-600 bg-indigo-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'} rounded-lg transition-colors`}
                            >
                                <FiSearch className="w-4 h-4" />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowFilters(!showFilters)}
                                className={`p-2 ${showFilters ? 'text-indigo-600 bg-indigo-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'} rounded-lg transition-colors`}
                            >
                                <FiFilter className="w-4 h-4" />
                            </motion.button>
                        </div>
                    </div>

                    {/* Search Bar */}
                    <AnimatePresence>
                        {showSearch && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mb-4 overflow-hidden"
                            >
                                <div className="space-y-3">
                                    <SearchBar
                                        initialQuery={searchQuery}
                                        onSearch={(query) => {
                                            setSearchQuery(query);
                                            setFilter('search');
                                        }}
                                        className="w-full"
                                    />
                                    
                                    {/* Search Filters */}
                                    <AnimatePresence>
                                        {showFilters && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <SearchFilters
                                                    filters={searchFilters}
                                                    onChange={(newFilters) => {
                                                        setSearchFilters(newFilters);
                                                        if (searchQuery || filter === 'search') {
                                                            refetch();
                                                        }
                                                    }}
                                                    popularTags={popularTags}
                                                    className="w-full"
                                                />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Filter Tabs */}
                    <div className="flex items-center space-x-1 bg-slate-100 rounded-xl p-1">
                        {[
                            { key: 'all', label: 'All', icon: null },
                            { key: 'trending', label: 'Trending', icon: FiTrendingUp },
                            { key: 'recent', label: 'Recent', icon: FiClock },
                            { key: 'following', label: 'Following', icon: FiUsers },
                            { key: 'search', label: 'Search', icon: FiSearch }
                        ].map((filterOption) => (
                            <motion.button
                                key={filterOption.key}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setFilter(filterOption.key)}
                                className={`flex-1 flex items-center justify-center space-x-1 px-3 py-2 rounded-lg font-medium transition-all ${
                                    filter === filterOption.key
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }${
                                        filterOption.key === 'search' && searchQuery
                                            ? ' bg-indigo-50 text-indigo-600'
                                            : ''
                                    }`}
                            >
                                {filterOption.icon && <filterOption.icon className="w-4 h-4" />}
                                <span>{filterOption.label}</span>
                            </motion.button>
                        ))}
                    </div>
                </div>

                {/* Loading State */}
                {isLoading && (
                    <div className="space-y-6">
                        {[...Array(3)].map((_, index) => (
                            <div key={index} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 animate-pulse">
                                <div className="flex items-center space-x-3 mb-4">
                                    <div className="w-10 h-10 bg-slate-200 rounded-full"></div>
                                    <div className="flex-1">
                                        <div className="h-4 bg-slate-200 rounded w-1/4 mb-2"></div>
                                        <div className="h-3 bg-slate-200 rounded w-1/3"></div>
                                    </div>
                                </div>
                                <div className="h-6 bg-slate-200 rounded w-3/4 mb-4"></div>
                                <div className="space-y-3">
                                    <div className="h-12 bg-slate-200 rounded"></div>
                                    <div className="h-12 bg-slate-200 rounded"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Polls List */}
                {!isLoading && allPolls.length > 0 && (
                    <div className="space-y-4">
                        <AnimatePresence>
                            {allPolls.map((poll) => (
                                <PollCard
                                    key={poll.id}
                                    poll={poll}
                                    onVote={handleVote}
                                    onLike={handleLike}
                                    onShare={handleShare}
                                    onComment={handleComment}
                                    onDelete={handleDelete}
                                    onBookmark={handleBookmark}
                                    isVoting={voteMutation.isLoading}
                                />
                            ))}
                        </AnimatePresence>
                        
                        {/* Load More Button */}
                        {hasNextPage && (
                            <div className="text-center py-6">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => fetchNextPage()}
                                    disabled={isFetchingNextPage}
                                    className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
                                >
                                    {isFetchingNextPage ? 'Loading...' : 'Load More Polls'}
                                </motion.button>
                            </div>
                        )}
                    </div>
                )}

                {/* Empty State */}
                {!isLoading && allPolls.length === 0 && (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            {filter === 'search' ? (
                                <FiSearch className="w-8 h-8 text-slate-400" />
                            ) : (
                                <FiUsers className="w-8 h-8 text-slate-400" />
                            )}
                        </div>
                        <h3 className="text-lg font-medium text-slate-900 mb-2">No polls found</h3>
                        <p className="text-slate-600 mb-6">
                            {filter === 'search'
                                ? "Try a different search term or filter"
                                : filter === 'following'
                                ? "Follow some users to see their polls here"
                                : "Be the first to create a poll!"
                            }
                        </p>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
                        >
                            Create Your First Poll
                        </motion.button>
                    </div>
                )}

                {/* Loading More Indicator */}
                {isFetchingNextPage && (
                    <div className="text-center py-8">
                        <div className="inline-flex items-center space-x-2 text-indigo-600">
                            <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading more polls...</span>
                        </div>
                    </div>
                )}
            </div>
            {/* QR Code Modal */}
            <QRCodeModal
                isOpen={qrCodeModal.isOpen}
                onClose={() => setQrCodeModal({ ...qrCodeModal, isOpen: false })}
                pollId={qrCodeModal.pollId}
                pollTitle={qrCodeModal.pollTitle}
            />
            
            {/* Email Invite Modal */}
            <EmailInviteModal
                isOpen={emailModal.isOpen}
                onClose={() => setEmailModal({ ...emailModal, isOpen: false })}
                pollId={emailModal.pollId}
                pollTitle={emailModal.pollTitle}
                senderName={user?.get('username') || 'A VoteFlow user'}
            />
        </>
    );
};

export default PollFeed;