import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    FiPlus,
    FiSearch,
    FiFilter,
    FiMoreVertical,
    FiUsers,
    FiBarChart2,
    FiClock,
    FiTrendingUp
} from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { PollService } from '../../services/parseService';
import { formatTimeAgo, formatNumber } from '../../utils/helpers';
import { POLL_STATUS } from '../../utils/constants';

const PollDashboard = ({ onCreatePoll }) => {
    const { user } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');

    // Fetch user's polls
    const { data: userPolls = [], isLoading, isError } = useQuery({
        queryKey: ['user-polls', user?.id],
        queryFn: async () => {
            if (!user) return [];

            // This would be a custom query to get user's polls
            const Parse = require('parse/dist/parse.min.js');
            const query = new Parse.Query('Poll');
            query.equalTo('author', user);
            query.descending('createdAt');
            query.limit(100);

            const results = await query.find();
            return results.map(poll => PollService.formatPoll(poll, user));
        },
        enabled: !!user,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    // Calculate stats from user polls
    const stats = useMemo(() => {
        const totalPolls = userPolls.length;
        const activePolls = userPolls.filter(p => p.status === POLL_STATUS.ACTIVE).length;
        const totalResponses = userPolls.reduce((sum, poll) => sum + (poll.totalVotes || 0), 0);
        const avgResponseRate = totalPolls > 0 ? Math.round((totalResponses / totalPolls) * 100) / 100 : 0;

        return [
            {
                label: 'Total Polls',
                value: totalPolls.toString(),
                change: '+0', // Would calculate from previous period
                icon: FiBarChart2,
                color: 'from-blue-500 to-indigo-600'
            },
            {
                label: 'Active Polls',
                value: activePolls.toString(),
                change: '+0',
                icon: FiTrendingUp,
                color: 'from-green-500 to-emerald-600'
            },
            {
                label: 'Total Responses',
                value: formatNumber(totalResponses),
                change: '+0',
                icon: FiUsers,
                color: 'from-purple-500 to-violet-600'
            },
            {
                label: 'Avg Responses',
                value: avgResponseRate.toString(),
                change: '+0',
                icon: FiClock,
                color: 'from-orange-500 to-red-600'
            }
        ];
    }, [userPolls]);

    const stats = [
        {
            label: 'Total Polls',
            value: '12',
            change: '+3',
            icon: FiBarChart2,
            color: 'from-blue-500 to-indigo-600'
        },
        {
            label: 'Active Polls',
            value: '5',
            change: '+1',
            icon: FiTrendingUp,
            color: 'from-green-500 to-emerald-600'
        },
        {
            label: 'Total Responses',
            value: '1,234',
            change: '+89',
            icon: FiUsers,
            color: 'from-purple-500 to-violet-600'
        },
        {
            label: 'Avg Response Rate',
            value: '78%',
            change: '+5%',
            icon: FiClock,
            color: 'from-orange-500 to-red-600'
        }
    ];

    const getStatusColor = (status) => {
        switch (status) {
            case 'active':
                return 'bg-green-100 text-green-800';
            case 'draft':
                return 'bg-yellow-100 text-yellow-800';
            case 'completed':
                return 'bg-gray-100 text-gray-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const filteredPolls = userPolls.filter(poll => {
        const matchesSearch = poll.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterStatus === 'all' || poll.status === filterStatus;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900">Poll Dashboard</h1>
                            <p className="text-slate-600 mt-1">Manage and analyze your polls</p>
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={onCreatePoll}
                            className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
                        >
                            <FiPlus className="w-5 h-5" />
                            <span>Create Poll</span>
                        </motion.button>
                    </div>
                </motion.div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {stats.map((stat, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                                    <stat.icon className="w-6 h-6 text-white" />
                                </div>
                                <span className="text-sm font-medium text-green-600">{stat.change}</span>
                            </div>
                            <div className="text-2xl font-bold text-slate-900 mb-1">{stat.value}</div>
                            <div className="text-sm text-slate-600">{stat.label}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Filters and Search */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-8"
                >
                    <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                        {/* Search */}
                        <div className="relative flex-1">
                            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Search polls..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            />
                        </div>

                        {/* Filter */}
                        <div className="relative">
                            <FiFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="pl-10 pr-8 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all appearance-none bg-white"
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="draft">Draft</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>
                    </div>
                </motion.div>

                {/* Polls List */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
                >
                    <div className="px-6 py-4 border-b border-slate-200">
                        <h2 className="text-lg font-semibold text-slate-900">Your Polls</h2>
                    </div>

                    {isLoading ? (
                        <div className="p-12 text-center">
                            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-slate-600">Loading your polls...</p>
                        </div>
                    ) : isError ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <FiBarChart2 className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-lg font-medium text-slate-900 mb-2">Failed to load polls</h3>
                            <p className="text-slate-600">Please try again later.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-200">
                            {filteredPolls.map((poll, index) => (
                                <motion.div
                                    key={poll.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="p-6 hover:bg-slate-50 transition-colors"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center space-x-3 mb-2">
                                                <h3 className="text-lg font-medium text-slate-900">{poll.title}</h3>
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(poll.status)}`}>
                                                    {poll.status}
                                                </span>
                                            </div>

                                            <div className="flex items-center space-x-6 text-sm text-slate-600">
                                                <div className="flex items-center space-x-1">
                                                    <FiUsers className="w-4 h-4" />
                                                    <span>{formatNumber(poll.totalVotes || 0)} responses</span>
                                                </div>
                                                <div className="flex items-center space-x-1">
                                                    <FiClock className="w-4 h-4" />
                                                    <span>Created {formatTimeAgo(poll.createdAt)}</span>
                                                </div>
                                                {poll.expiresAt && (
                                                    <div className="flex items-center space-x-1">
                                                        <span>Expires {formatTimeAgo(poll.expiresAt)}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-3">
                                            <motion.button
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                                className="px-4 py-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                            >
                                                View Results
                                            </motion.button>

                                            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                                                <FiMoreVertical className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}

                    {filteredPolls.length === 0 && (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <FiBarChart2 className="w-8 h-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-medium text-slate-900 mb-2">No polls found</h3>
                            <p className="text-slate-600 mb-6">
                                {searchTerm || filterStatus !== 'all'
                                    ? 'Try adjusting your search or filter criteria.'
                                    : 'Create your first poll to get started.'
                                }
                            </p>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onCreatePoll}
                                className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
                            >
                                Create Your First Poll
                            </motion.button>
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
};

export default PollDashboard;