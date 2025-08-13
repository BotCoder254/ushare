import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiTrendingUp, 
  FiClock, 
  FiUsers, 
  FiHash, 
  FiZap, 
  FiRefreshCw,
  FiMessageCircle,
  FiEye,
  FiArrowRight,
  FiFilter
} from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { TrendingService } from '../services/parseService';
import { formatTimeAgo, formatNumber } from '../utils/helpers';
import { SearchFilters } from '../components/search';
import Sidebar from '../components/layout/Sidebar';
import TrendingColumn from '../components/layout/TrendingColumn';
import { useAuth } from '../components/auth/AuthProvider';

const TrendingPage = () => {
  const { user } = useAuth();
  const [timeframe, setTimeframe] = useState('day');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    timeframe: 'any',
    category: null,
    tags: [],
    location: null
  });
  const [popularTags, setPopularTags] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Fetch trending polls
  const { 
    data: trendingPolls = [], 
    isLoading: pollsLoading, 
    refetch: refetchPolls 
  } = useQuery({
    queryKey: ['trending-polls', timeframe, JSON.stringify(filters)],
    queryFn: () => TrendingService.getTrendingPolls(timeframe, 20),
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchInterval: 1000 * 60 * 10, // Refetch every 10 minutes
  });

  // Fetch trending tags
  const { 
    data: trendingTags = [], 
    isLoading: tagsLoading 
  } = useQuery({
    queryKey: ['trending-tags', timeframe],
    queryFn: () => TrendingService.getTrendingTags(timeframe, 10),
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60 * 15, // Refetch every 15 minutes
  });

  // Fetch hot topics
  const { 
    data: hotTopics = [], 
    isLoading: topicsLoading 
  } = useQuery({
    queryKey: ['hot-topics'],
    queryFn: () => TrendingService.getHotTopics(5),
    staleTime: 1000 * 60 * 10, // 10 minutes
    refetchInterval: 1000 * 60 * 20, // Refetch every 20 minutes
  });

  // Fetch community stats
  const { 
    data: communityStats = {}, 
    isLoading: statsLoading 
  } = useQuery({
    queryKey: ['community-stats'],
    queryFn: () => TrendingService.getCommunityStats(),
    staleTime: 1000 * 60 * 15, // 15 minutes
    refetchInterval: 1000 * 60 * 30, // Refetch every 30 minutes
  });

  // Set popular tags for filters
  useEffect(() => {
    if (trendingTags.length > 0) {
      setPopularTags(trendingTags.map(tag => tag.name));
    }
  }, [trendingTags]);

  const handleRefresh = () => {
    refetchPolls();
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-full z-30 transition-all duration-300 ${
        sidebarCollapsed ? 'w-20' : 'w-72'
      }`}>
        <Sidebar
          user={user}
          isCollapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          onCreatePoll={() => {}}
        />
      </div>

      {/* Main Content Container */}
      <div className="flex-1 flex">
        {/* Center Column */}
        <motion.main
          initial={false}
          animate={{
            marginLeft: sidebarCollapsed ? 80 : 288, // 72 * 4 = 288px (w-72)
          }}
          transition={{ duration: 0.3 }}
          className="flex-1 overflow-y-auto xl:mr-80" // Add right margin for trending column on desktop
        >
          <div className="max-w-4xl mx-auto p-6">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <FiTrendingUp className="w-8 h-8 text-indigo-600" />
                  <h1 className="text-3xl font-bold text-slate-900">Trending Now</h1>
                </div>
                <div className="flex items-center space-x-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleRefresh}
                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <FiRefreshCw className="w-5 h-5" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowFilters(!showFilters)}
                    className={`p-2 ${showFilters ? 'text-indigo-600 bg-indigo-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'} rounded-lg transition-colors`}
                  >
                    <FiFilter className="w-5 h-5" />
                  </motion.button>
                </div>
              </div>

              {/* Timeframe selector */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-6 gap-4">
                <p className="text-slate-600 max-w-2xl">
                  Discover what's hot right now in the community. See trending polls, popular topics, and active discussions.
                </p>
                <div className="flex items-center space-x-1 bg-slate-100 rounded-xl p-1">
                  {['hour', 'day', 'week', 'month'].map((period) => (
                    <button
                      key={period}
                      onClick={() => setTimeframe(period)}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-all capitalize ${
                        timeframe === period
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {period === 'day' ? 'today' : period}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filters */}
              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6 overflow-hidden"
                  >
                    <SearchFilters
                      filters={filters}
                      onChange={handleFilterChange}
                      popularTags={popularTags}
                      className="w-full"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Community Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {statsLoading ? (
                  [...Array(4)].map((_, index) => (
                    <div key={index} className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 animate-pulse">
                      <div className="h-8 bg-slate-200 rounded w-16 mb-2"></div>
                      <div className="h-4 bg-slate-200 rounded w-24"></div>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="bg-white rounded-xl p-4 lg:p-6 shadow-sm border border-slate-200">
                      <div className="text-2xl lg:text-3xl font-bold text-indigo-600">
                        {formatNumber(communityStats.activeUsers || 0)}
                      </div>
                      <div className="text-sm text-slate-600">Active Users</div>
                    </div>
                    <div className="bg-white rounded-xl p-4 lg:p-6 shadow-sm border border-slate-200">
                      <div className="text-2xl lg:text-3xl font-bold text-purple-600">
                        {formatNumber(communityStats.pollsToday || 0)}
                      </div>
                      <div className="text-sm text-slate-600">Polls Today</div>
                    </div>
                    <div className="bg-white rounded-xl p-4 lg:p-6 shadow-sm border border-slate-200">
                      <div className="text-2xl lg:text-3xl font-bold text-green-600">
                        {formatNumber(communityStats.totalVotes || 0)}
                      </div>
                      <div className="text-sm text-slate-600">Total Votes</div>
                    </div>
                    <div className="bg-white rounded-xl p-4 lg:p-6 shadow-sm border border-slate-200">
                      <div className="text-2xl lg:text-3xl font-bold text-orange-600">
                        {communityStats.countries || 0}
                      </div>
                      <div className="text-sm text-slate-600">Countries</div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Main content */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              {/* Trending Polls */}
              <div className="xl:col-span-2">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="p-4 lg:p-6 border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                      <FiTrendingUp className="w-5 h-5 text-orange-500" />
                      <h2 className="text-xl font-bold text-slate-900">Trending Polls</h2>
                    </div>
                  </div>

                  {pollsLoading ? (
                    <div className="divide-y divide-slate-200">
                      {[...Array(5)].map((_, index) => (
                        <div key={index} className="p-4 lg:p-6 animate-pulse">
                          <div className="flex items-start space-x-4">
                            <div className="w-10 h-10 bg-slate-200 rounded-full flex-shrink-0"></div>
                            <div className="flex-1 min-w-0">
                              <div className="h-5 bg-slate-200 rounded w-3/4 mb-2"></div>
                              <div className="h-4 bg-slate-200 rounded w-1/2 mb-4"></div>
                              <div className="space-y-2">
                                <div className="h-8 bg-slate-200 rounded"></div>
                                <div className="h-8 bg-slate-200 rounded"></div>
                              </div>
                              <div className="flex justify-between mt-4">
                                <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                                <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : trendingPolls.length > 0 ? (
                    <div className="divide-y divide-slate-200">
                      {trendingPolls.map((poll, index) => (
                        <motion.div
                          key={poll.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: index * 0.05 }}
                          className="p-4 lg:p-6 hover:bg-slate-50 transition-colors"
                        >
                          <Link to={`/poll/${poll.id}`} className="block">
                            <div className="flex items-start space-x-4">
                              <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-white font-medium text-sm">
                                  {poll.author?.charAt(0).toUpperCase() || 'A'}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-2">
                                  <h3 className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors truncate pr-2">
                                    {poll.title}
                                  </h3>
                                  <span className="text-sm font-medium text-green-600 flex-shrink-0">{poll.trend}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 mb-4">
                                  <span className="truncate">{poll.author}</span>
                                  <span>•</span>
                                  <div className="flex items-center space-x-1">
                                    <FiClock className="w-3 h-3" />
                                    <span>{formatTimeAgo(poll.createdAt)}</span>
                                  </div>
                                  <span>•</span>
                                  <span className="capitalize">{poll.category || 'General'}</span>
                                </div>
                                
                                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mt-4">
                                  <div className="flex items-center space-x-1">
                                    <FiUsers className="w-4 h-4" />
                                    <span>{formatNumber(poll.votes)} votes</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <FiMessageCircle className="w-4 h-4" />
                                    <span>{formatNumber(poll.commentCount || 0)} comments</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <FiEye className="w-4 h-4" />
                                    <span>{formatNumber(poll.viewCount || 0)} views</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 px-4 text-slate-500">
                      <FiTrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium text-slate-700 mb-2">No trending polls right now</p>
                      <p className="text-slate-500 mb-6">Check back later or create your own poll</p>
                      <Link to="/create-poll">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
                        >
                          Create a Poll
                        </motion.button>
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Sidebar Content (visible on xl screens in center, hidden on mobile due to fixed right column) */}
              <div className="xl:hidden space-y-6">
                {/* Trending Tags */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="p-4 lg:p-6 border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                      <FiHash className="w-5 h-5 text-blue-500" />
                      <h2 className="text-xl font-bold text-slate-900">Trending Tags</h2>
                    </div>
                  </div>

                  {tagsLoading ? (
                    <div className="p-4 lg:p-6 space-y-4">
                      {[...Array(5)].map((_, index) => (
                        <div key={index} className="flex items-center justify-between animate-pulse">
                          <div className="h-5 bg-slate-200 rounded w-1/2"></div>
                          <div className="h-5 bg-slate-200 rounded w-1/4"></div>
                        </div>
                      ))}
                    </div>
                  ) : trendingTags.length > 0 ? (
                    <div className="p-4 lg:p-6 space-y-4">
                      {trendingTags.map((tag, index) => (
                        <motion.div
                          key={tag.name}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-center justify-between"
                        >
                          <Link to={`/search?tags=${tag.name}`} className="flex items-center space-x-2 hover:text-indigo-600 transition-colors min-w-0">
                            <span className="text-slate-400">#</span>
                            <span className="font-medium text-slate-900 truncate">{tag.name}</span>
                          </Link>
                          <div className="flex items-center space-x-2 flex-shrink-0">
                            <span className="text-slate-600 text-sm">{tag.count} polls</span>
                            <span className="text-green-600 font-medium text-sm">{tag.trend}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <FiHash className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No trending tags</p>
                    </div>
                  )}
                </div>

                {/* Hot Topics */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="p-4 lg:p-6 border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                      <FiZap className="w-5 h-5 text-yellow-500" />
                      <h2 className="text-xl font-bold text-slate-900">Hot Topics</h2>
                    </div>
                  </div>

                  {topicsLoading ? (
                    <div className="p-4 lg:p-6 space-y-6">
                      {[...Array(3)].map((_, index) => (
                        <div key={index} className="animate-pulse">
                          <div className="h-6 bg-slate-200 rounded w-3/4 mb-2"></div>
                          <div className="h-4 bg-slate-200 rounded w-full mb-3"></div>
                          <div className="flex justify-between">
                            <div className="h-3 bg-slate-200 rounded w-1/3"></div>
                            <div className="h-3 bg-slate-200 rounded w-1/4"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : hotTopics.length > 0 ? (
                    <div className="p-4 lg:p-6 space-y-6">
                      {hotTopics.map((topic, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="group"
                        >
                          <Link to={`/search?category=${topic.title.toLowerCase()}`}>
                            <h3 className="font-semibold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                              {topic.title}
                            </h3>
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
                                  <FiTrendingUp className="w-3 h-3" />
                                  <span>{topic.polls} polls</span>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <FiZap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No hot topics right now</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.main>

        {/* Fixed Right Column - Trending Column (Desktop only) */}
        <div className="hidden xl:block fixed right-0 top-0 h-full w-80 z-20 bg-white border-l border-slate-200">
          <div className="h-full overflow-y-auto">
            <TrendingColumn />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrendingPage;