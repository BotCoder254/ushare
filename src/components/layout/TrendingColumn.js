import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
    FiTrendingUp,
    FiClock,
    FiUsers,
    FiArrowRight,
    FiHash,
    FiStar,
    FiZap,
    FiRefreshCw
} from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import { TrendingService } from '../../services/parseService';
import { formatNumber } from '../../utils/helpers';

const TrendingColumn = () => {
    const [timeframe, setTimeframe] = useState('day');

    // Fetch trending polls
    const { data: trendingPolls = [], isLoading: pollsLoading, refetch: refetchPolls } = useQuery({
        queryKey: ['trending-polls', timeframe],
        queryFn: () => TrendingService.getTrendingPolls(timeframe, 4),
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchInterval: 1000 * 60 * 10, // Refetch every 10 minutes
    });

    // Fetch trending tags
    const { data: trendingTags = [], isLoading: tagsLoading } = useQuery({
        queryKey: ['trending-tags', timeframe],
        queryFn: () => TrendingService.getTrendingTags(timeframe, 5),
        staleTime: 1000 * 60 * 5,
        refetchInterval: 1000 * 60 * 15, // Refetch every 15 minutes
    });

    // Fetch hot topics
    const { data: hotTopics = [], isLoading: topicsLoading } = useQuery({
        queryKey: ['hot-topics'],
        queryFn: () => TrendingService.getHotTopics(3),
        staleTime: 1000 * 60 * 10, // 10 minutes
        refetchInterval: 1000 * 60 * 20, // Refetch every 20 minutes
    });

    // Fetch community stats
    const { data: communityStats = {}, isLoading: statsLoading } = useQuery({
        queryKey: ['community-stats'],
        queryFn: () => TrendingService.getCommunityStats(),
        staleTime: 1000 * 60 * 15, // 15 minutes
        refetchInterval: 1000 * 60 * 30, // Refetch every 30 minutes
    });

    const handleRefresh = () => {
        refetchPolls();
    };

    return (
        <div className="w-80 bg-white border-l border-slate-200 h-full overflow-y-auto">
            <div className="p-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <h2 className="text-xl font-bold text-slate-900">Trending</h2>
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={handleRefresh}
                            className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                        >
                            <FiRefreshCw className="w-4 h-4" />
                        </motion.button>
                    </div>
                    <div className="flex items-center space-x-1 bg-slate-100 rounded-lg p-1">
                        {['hour', 'day', 'week', 'month'].map((period) => (
                            <button
                                key={period}
                                onClick={() => setTimeframe(period)}
                                className={`px-3 py-1 text-sm font-medium rounded-md transition-all capitalize ${timeframe === period
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                {period === 'day' ? 'today' : period}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Trending Polls */}
                <div>
                    <div className="flex items-center space-x-2 mb-4">
                        <FiTrendingUp className="w-5 h-5 text-orange-500" />
                        <h3 className="font-semibold text-slate-900">Hot Polls</h3>
                    </div>

                    {pollsLoading ? (
                        <div className="space-y-3">
                            {[...Array(4)].map((_, index) => (
                                <div key={index} className="p-4 bg-slate-50 rounded-xl animate-pulse">
                                    <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                                    <div className="h-3 bg-slate-200 rounded w-1/2 mb-2"></div>
                                    <div className="flex justify-between">
                                        <div className="h-3 bg-slate-200 rounded w-1/4"></div>
                                        <div className="h-3 bg-slate-200 rounded w-1/6"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : trendingPolls.length > 0 ? (
                        <div className="space-y-3">
                            {trendingPolls.map((poll, index) => (
                                <motion.div
                                    key={poll.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    whileHover={{ scale: 1.02 }}
                                    className="p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group"
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex-1">
                                            <h4 className="font-medium text-slate-900 text-sm leading-tight mb-1 group-hover:text-indigo-600 transition-colors">
                                                {poll.title}
                                            </h4>
                                            <div className="flex items-center space-x-2 text-xs text-slate-600">
                                                <span>by {poll.author}</span>
                                                <span>•</span>
                                                <div className="flex items-center space-x-1">
                                                    <FiClock className="w-3 h-3" />
                                                    <span>{poll.timeAgo}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs font-medium text-green-600">{poll.trend}</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-1 text-xs text-slate-600">
                                            <FiUsers className="w-3 h-3" />
                                            <span>{formatNumber(poll.votes)} votes</span>
                                        </div>
                                        <span className="px-2 py-1 bg-white rounded-full text-xs font-medium text-slate-700">
                                            {poll.category}
                                        </span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-slate-500">
                            <FiTrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No trending polls right now</p>
                        </div>
                    )}

                    {!pollsLoading && trendingPolls.length > 0 && (
                        <Link to="/trending">
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="w-full mt-4 flex items-center justify-center space-x-2 py-2 text-sm text-indigo-600 hover:text-indigo-700 transition-colors"
                            >
                                <span>View all trending</span>
                                <FiArrowRight className="w-4 h-4" />
                            </motion.button>
                        </Link>
                    )}
                </div>

                {/* Trending Tags */}
                <div>
                    <div className="flex items-center space-x-2 mb-4">
                        <FiHash className="w-5 h-5 text-blue-500" />
                        <h3 className="font-semibold text-slate-900">Trending Tags</h3>
                    </div>

                    {tagsLoading ? (
                        <div className="space-y-2">
                            {[...Array(5)].map((_, index) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg animate-pulse">
                                    <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                                    <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                                </div>
                            ))}
                        </div>
                    ) : trendingTags.length > 0 ? (
                        <div className="space-y-2">
                            {trendingTags.map((tag, index) => (
                                <motion.div
                                    key={tag.name}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    whileHover={{ scale: 1.02 }}
                                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    <div className="flex items-center space-x-2">
                                        <span className="text-slate-400">#</span>
                                        <span className="font-medium text-slate-900">{tag.name}</span>
                                    </div>
                                    <div className="flex items-center space-x-2 text-sm">
                                        <span className="text-slate-600">{tag.count}</span>
                                        <span className="text-green-600 font-medium">{tag.trend}</span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-6 text-slate-500">
                            <FiHash className="w-6 h-6 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No trending tags</p>
                        </div>
                    )}
                </div>

                {/* Hot Topics */}
                <div>
                    <div className="flex items-center space-x-2 mb-4">
                        <FiZap className="w-5 h-5 text-yellow-500" />
                        <h3 className="font-semibold text-slate-900">Hot Topics</h3>
                    </div>

                    {topicsLoading ? (
                        <div className="space-y-4">
                            {[...Array(3)].map((_, index) => (
                                <div key={index} className="p-4 border border-slate-200 rounded-xl animate-pulse">
                                    <div className="h-5 bg-slate-200 rounded w-3/4 mb-2"></div>
                                    <div className="h-4 bg-slate-200 rounded w-full mb-3"></div>
                                    <div className="flex justify-between">
                                        <div className="h-3 bg-slate-200 rounded w-1/3"></div>
                                        <div className="h-3 bg-slate-200 rounded w-1/4"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : hotTopics.length > 0 ? (
                        <div className="space-y-4">
                            {hotTopics.map((topic, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    whileHover={{ scale: 1.02 }}
                                    className="p-4 border border-slate-200 rounded-xl hover:border-indigo-300 hover:shadow-sm transition-all cursor-pointer group"
                                >
                                    <h4 className="font-semibold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                                        {topic.title}
                                    </h4>
                                    <p className="text-sm text-slate-600 mb-3 leading-relaxed">
                                        {topic.description}
                                    </p>
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <div className="flex items-center space-x-3">
                                            <div className="flex items-center space-x-1">
                                                <FiUsers className="w-3 h-3" />
                                                <span>{topic.participants} participants</span>
                                            </div>
                                            <div className="flex items-center space-x-1">
                                                <FiStar className="w-3 h-3" />
                                                <span>{topic.polls} polls</span>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-6 text-slate-500">
                            <FiZap className="w-6 h-6 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No hot topics right now</p>
                        </div>
                    )}
                </div>

                {/* Quick Stats */}
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-4">
                    <h3 className="font-semibold text-slate-900 mb-3">Community Stats</h3>
                    {statsLoading ? (
                        <div className="grid grid-cols-2 gap-4">
                            {[...Array(4)].map((_, index) => (
                                <div key={index} className="text-center animate-pulse">
                                    <div className="h-8 bg-slate-200 rounded w-12 mx-auto mb-1"></div>
                                    <div className="h-3 bg-slate-200 rounded w-16 mx-auto"></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="text-center">
                                <div className="text-2xl font-bold text-indigo-600">
                                    {formatNumber(communityStats.activeUsers || 0)}
                                </div>
                                <div className="text-xs text-slate-600">Active Users</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-purple-600">
                                    {formatNumber(communityStats.pollsToday || 0)}
                                </div>
                                <div className="text-xs text-slate-600">Polls Today</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-green-600">
                                    {formatNumber(communityStats.totalVotes || 0)}
                                </div>
                                <div className="text-xs text-slate-600">Total Votes</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-orange-600">
                                    {communityStats.countries || 0}
                                </div>
                                <div className="text-xs text-slate-600">Countries</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="text-center pt-4 border-t border-slate-200">
                    <p className="text-xs text-slate-500 mb-2">
                        Join the conversation
                    </p>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-sm font-medium hover:shadow-lg transition-all"
                    >
                        Create Your Poll
                    </motion.button>
                </div>
            </div>
        </div>
    );
};

export default TrendingColumn;