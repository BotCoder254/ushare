import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Sidebar from '../components/layout/Sidebar';
import PollFeed from '../components/polls/PollFeed';
import TrendingColumn from '../components/layout/TrendingColumn';
import PollComposer from '../components/polls/PollComposer';
import { useAuth } from '../components/auth/AuthProvider';
import services from '../services/parseService';
import { formatNumber } from '../utils/helpers';

const { PollService, UserStatsService } = services;

const Dashboard = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleCreatePoll = () => {
    setShowComposer(true);
  };

  const handleSavePoll = (pollData) => {
    console.log('Saving poll:', pollData);
    // Implement poll creation logic with Parse
    // This would typically involve:
    // 1. Validating the poll data
    // 2. Creating a new Poll object in Parse
    // 3. Updating the UI optimistically
    // 4. Handling success/error states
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
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          onCreatePoll={handleCreatePoll}
        />
      </div>

      {/* Main Content Container */}
      <div className="flex-1 flex">
        {/* Center Column - Feed */}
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
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-slate-900">
                    Welcome back, {user?.get('username') || 'User'}!
                  </h1>
                  <p className="text-slate-600 mt-1">
                    Discover trending polls and share your opinions
                  </p>
                </div>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCreatePoll}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all xl:hidden"
                >
                  Create Poll
                </motion.button>
              </div>
            </motion.div>

            {/* Quick Stats */}
            <UserStats user={user} />

            {/* Poll Feed */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <PollFeed />
            </motion.div>
          </div>
        </motion.main>

        {/* Right Column - Trending (Desktop only) */}
        <div className="hidden xl:block fixed right-0 top-0 h-full w-80 z-20 bg-white border-l border-slate-200">
          <div className="h-full overflow-y-auto">
            <TrendingColumn />
          </div>
        </div>
      </div>

      {/* Poll Composer Modal */}
      <PollComposer
        isOpen={showComposer}
        onClose={() => setShowComposer(false)}
        onSave={handleSavePoll}
      />

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 xl:hidden z-40">
        <div className="grid grid-cols-5 gap-1 p-2">
          {[
            {
              icon: '🏠',
              label: 'Home',
              active: location.pathname === '/dashboard',
              action: () => navigate('/dashboard')
            },
            {
              icon: '📊',
              label: 'Trending',
              active: location.pathname === '/trending',
              action: () => navigate('/trending')
            },
            {
              icon: '➕',
              label: 'Create',
              active: false,
              action: handleCreatePoll
            },
            {
              icon: '🔍',
              label: 'Search',
              active: location.pathname === '/search',
              action: () => navigate('/search')
            },
            {
              icon: '👤',
              label: 'Profile',
              active: location.pathname === '/profile',
              action: () => navigate('/profile')
            }
          ].map((item, index) => (
            <motion.button
              key={index}
              whileTap={{ scale: 0.95 }}
              onClick={item.action}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg transition-colors ${
                item.active
                  ? 'text-indigo-600 bg-indigo-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="text-xl mb-1">{item.icon}</span>
              <span className="text-xs font-medium">{item.label}</span>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};

// User Stats Component
const UserStats = ({ user }) => {
  // Fetch user stats
  const { data: stats, isLoading } = useQuery({
    queryKey: ['user-stats', user?.id],
    queryFn: () => UserStatsService.getUserStats(user),
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchInterval: 1000 * 60 * 10, // Refetch every 10 minutes
  });

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8"
      >
        {[...Array(4)].map((_, index) => (
          <div
            key={index}
            className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 animate-pulse"
          >
            <div className="h-6 bg-slate-200 rounded w-1/2 mb-2"></div>
            <div className="h-4 bg-slate-200 rounded w-3/4"></div>
          </div>
        ))}
      </motion.div>
    );
  }

  const statItems = [
    {
      label: 'Your Polls',
      value: stats ? formatNumber(stats.polls.count) : '0',
      change: stats?.polls.change || '+0'
    },
    {
      label: 'Total Votes',
      value: stats ? formatNumber(stats.votes.count) : '0',
      change: stats?.votes.change || '+0'
    },
    {
      label: 'Followers',
      value: stats ? formatNumber(stats.followers.count) : '0',
      change: stats?.followers.change || '+0'
    },
    {
      label: 'Engagement',
      value: stats?.engagement.rate || '0%',
      change: stats?.engagement.change || '+0%'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8"
    >
      {statItems.map((stat, index) => (
        <div
          key={index}
          className="bg-white rounded-xl p-4 shadow-sm border border-slate-200"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
              <div className="text-sm text-slate-600">{stat.label}</div>
            </div>
            <div className="text-sm font-medium text-green-600">{stat.change}</div>
          </div>
        </div>
      ))}
    </motion.div>
  );
};

export default Dashboard;