import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FiBookmark, FiRefreshCw, FiFilter } from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import Sidebar from '../components/layout/Sidebar';
import TrendingColumn from '../components/layout/TrendingColumn';
import PollFeed from '../components/polls/PollFeed';
import { useAuth } from '../components/auth/AuthProvider';
import services from '../services/parseService';

const { PollService } = services;

const SavedPage = () => {
  const { user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Fetch user's saved polls
  const { 
    data: savedPolls = [], 
    isLoading, 
    refetch 
  } = useQuery({
    queryKey: ['saved-polls', user?.id],
    queryFn: () => PollService.getPolls({
      filter: 'saved',
      user,
      page: 0,
      limit: 20
    }),
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const handleRefresh = () => {
    refetch();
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
          <div className="max-w-2xl mx-auto p-6">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <FiBookmark className="w-8 h-8 text-indigo-600" />
                  <h1 className="text-3xl font-bold text-slate-900">Saved Polls</h1>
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

              <p className="text-slate-600 mb-6">
                Polls you've bookmarked for later
              </p>
            </div>

            {/* Poll Feed */}
            <PollFeed filter="saved" />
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

export default SavedPage;