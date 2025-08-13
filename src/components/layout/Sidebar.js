import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FiHome,
  FiTrendingUp,
  FiBookmark,
  FiEdit3,
  FiSettings,
  FiUser,
  FiBarChart2,
  FiHeart,
  FiMenu,
  FiX,
  FiPlus,
  FiSearch,
  FiLogOut
} from 'react-icons/fi';
import services from '../../services/parseService';
import Parse from 'parse/dist/parse.min.js';

const { PollService } = services;

const Sidebar = ({ user, isCollapsed, onToggle, onCreatePoll }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeItem, setActiveItem] = useState('home');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  
  // Set active item based on current route
  useEffect(() => {
    const path = location.pathname;
    if (path === '/dashboard') {
      setActiveItem('home');
    } else if (path === '/trending') {
      setActiveItem('trending');
    } else if (path === '/search') {
      setActiveItem('search');
    } else if (path.includes('/polls/my')) {
      setActiveItem('my-polls');
    } else if (path.includes('/saved')) {
      setActiveItem('saved');
    } else if (path.includes('/liked')) {
      setActiveItem('liked');
    } else if (path.includes('/profile')) {
      setActiveItem('profile');
    } else if (path.includes('/settings')) {
      setActiveItem('settings');
    }
  }, [location]);
  
  // Handle window resize for responsive design
  useEffect(() => {
    const handleResize = () => {
      const newIsMobile = window.innerWidth < 1024;
      setIsMobile(newIsMobile);
      
      // Auto-collapse sidebar on small screens
      if (window.innerWidth < 768 && !isCollapsed) {
        onToggle();
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isCollapsed, onToggle]);
  
  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Only handle if Alt/Option key is pressed
      if (e.altKey) {
        const key = e.key.toLowerCase();
        
        // Find menu item with matching shortcut
        const allItems = [...menuItems, ...bottomItems];
        const matchingItem = allItems.find(item => item.shortcut.toLowerCase() === key);
        
        if (matchingItem) {
          e.preventDefault();
          handleItemClick(matchingItem.id);
        }
        
        // Toggle sidebar with Alt+B
        if (key === 'b') {
          e.preventDefault();
          onToggle();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch menu item counts
  const { data: menuCounts = {} } = useQuery({
    queryKey: ['menu-counts', user?.id],
    queryFn: async () => {
      if (!user) return {};
      
      try {
        // Get user's polls count
        const pollQuery = new Parse.Query('Poll');
        pollQuery.equalTo('author', user);
        const pollCount = await pollQuery.count();
        
        // Get drafts count
        const draftQuery = new Parse.Query('Poll');
        draftQuery.equalTo('author', user);
        draftQuery.equalTo('status', 'draft');
        const draftCount = await draftQuery.count();
        
        // Get saved polls count
        const savedQuery = new Parse.Query('SavedPoll');
        savedQuery.equalTo('user', user);
        const savedCount = await savedQuery.count();
        
        // Get liked polls count
        const likedQuery = new Parse.Query('Poll');
        likedQuery.equalTo('likedBy', user.id);
        const likedCount = await likedQuery.count();
        
        return {
          myPolls: pollCount,
          drafts: draftCount,
          saved: savedCount,
          liked: likedCount
        };
      } catch (error) {
        console.error('Error fetching menu counts:', error);
        return {};
      }
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const menuItems = [
    {
      id: 'home',
      label: 'Home',
      icon: FiHome,
      count: null,
      shortcut: 'H'
    },
    {
      id: 'trending',
      label: 'Trending',
      icon: FiTrendingUp,
      count: null,
      shortcut: 'T'
    },
    {
      id: 'search',
      label: 'Search',
      icon: FiSearch,
      count: null,
      shortcut: 'F'
    },
    {
      id: 'my-polls',
      label: 'My Polls',
      icon: FiBarChart2,
      count: menuCounts.myPolls || 0,
      shortcut: 'M'
    },
    {
      id: 'drafts',
      label: 'Drafts',
      icon: FiEdit3,
      count: menuCounts.drafts || 0,
      shortcut: 'D'
    },
    {
      id: 'saved',
      label: 'Saved',
      icon: FiBookmark,
      count: menuCounts.saved || 0,
      shortcut: 'S'
    },
    {
      id: 'liked',
      label: 'Liked',
      icon: FiHeart,
      count: menuCounts.liked || 0,
      shortcut: 'L'
    }
  ];

  const bottomItems = [
    {
      id: 'profile',
      label: 'Profile',
      icon: FiUser,
      shortcut: 'P'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: FiSettings,
      shortcut: ','
    },
    {
      id: 'logout',
      label: 'Logout',
      icon: FiLogOut,
      shortcut: 'L',
      indicator: 'red'
    }
  ];

  const handleItemClick = (itemId) => {
    setActiveItem(itemId);
    
    // Navigate to the appropriate route
    switch (itemId) {
      case 'home':
        navigate('/dashboard');
        break;
      case 'trending':
        navigate('/trending');
        break;
      case 'search':
        navigate('/search');
        break;
      case 'my-polls':
        navigate('/polls/my');
        break;
      case 'drafts':
        navigate('/polls/drafts');
        break;
      case 'saved':
        navigate('/saved');
        break;
      case 'liked':
        navigate('/liked');
        break;
      case 'profile':
        navigate('/profile');
        break;
      case 'settings':
        navigate('/settings');
        break;
      case 'logout':
        // Handle logout
        if (window.confirm('Are you sure you want to logout?')) {
          // Use the services directly
          const { UserService } = services;
          UserService.logout().then(() => {
            // Redirect to landing page after logout
            navigate('/', { replace: true });
          });
        }
        return; // Don't continue with auto-close sidebar
      default:
        navigate('/dashboard');
    }
    
    // Auto-close sidebar on mobile after navigation
    if (isMobile && !isCollapsed) {
      onToggle();
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {!isCollapsed && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            onClick={onToggle}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <div className="h-full bg-white border-r border-slate-200 flex flex-col shadow-lg lg:shadow-none">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 flex-shrink-0">
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center space-x-2"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">VF</span>
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent truncate">
                  VoteFlow
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          
          <button
            onClick={onToggle}
            className="p-2 text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={`${isCollapsed ? "Expand" : "Collapse"} sidebar (Alt+B)`}
          >
            {isCollapsed ? <FiMenu className="w-5 h-5" /> : <FiX className="w-5 h-5" />}
          </button>
        </div>

        {/* Create Poll Button */}
        <div className="p-4 flex-shrink-0">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onCreatePoll}
            className={`w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all ${
              isCollapsed ? 'px-3' : 'px-4'
            }`}
          >
            <FiPlus className="w-5 h-5 flex-shrink-0" />
            <AnimatePresence>
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="truncate"
                >
                  Create Poll
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-2 overflow-y-auto">
          <div className="space-y-1">
            {menuItems.map((item) => (
              <motion.button
                key={item.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-3 rounded-xl transition-all group ${
                  activeItem === item.id
                    ? 'bg-indigo-50 text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                title={`${item.label} (Alt+${item.shortcut})`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${
                  activeItem === item.id ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
                }`} />
                
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="flex items-center justify-between flex-1 min-w-0"
                    >
                      <span className="font-medium truncate">{item.label}</span>
                      {item.count !== null && item.count > 0 && (
                        <span className={`px-2 py-1 text-xs rounded-full flex-shrink-0 ml-2 ${
                          activeItem === item.id
                            ? 'bg-indigo-100 text-indigo-600'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {item.count > 99 ? '99+' : item.count}
                        </span>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            ))}
          </div>
        </nav>

        {/* User Profile */}
        {user && (
          <div className="p-4 border-t border-slate-200 flex-shrink-0">
            <AnimatePresence>
              {!isCollapsed ? (
                <UserProfileCard user={user} />
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex justify-center"
                >
                  <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium text-sm">
                      {user.get('username')?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Bottom Navigation */}
        <div className="p-4 border-t border-slate-200 flex-shrink-0">
          <div className="space-y-1">
            {bottomItems.map((item) => (
              <motion.button
                key={item.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-all group ${
                  activeItem === item.id
                    ? 'bg-indigo-50 text-indigo-600'
                    : item.id === 'logout'
                      ? 'text-red-600 hover:bg-red-50'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                title={`${item.label} (Alt+${item.shortcut})`}
              >
                <div className="relative">
                  <item.icon className={`w-5 h-5 flex-shrink-0 ${
                    activeItem === item.id
                      ? 'text-indigo-600'
                      : item.id === 'logout'
                        ? 'text-red-500'
                        : 'text-slate-400 group-hover:text-slate-600'
                  }`} />
                  {item.indicator === 'red' && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                  )}
                </div>
                
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className={`font-medium truncate ${item.id === 'logout' ? 'text-red-600' : ''}`}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

// User Profile Card with real-time data
const UserProfileCard = ({ user }) => {
  // Fetch user profile stats
  const { data: stats = {}, isLoading } = useQuery({
    queryKey: ['user-profile-stats', user?.id],
    queryFn: async () => {
      if (!user) return {};
      
      try {
        // Get user's polls count
        const pollQuery = new Parse.Query('Poll');
        pollQuery.equalTo('author', user);
        const pollCount = await pollQuery.count();
        
        // Get total votes on user's polls
        const userPollsQuery = new Parse.Query('Poll');
        userPollsQuery.equalTo('author', user);
        const userPolls = await userPollsQuery.find();
        const totalVotes = userPolls.reduce((sum, poll) => sum + (poll.get('totalVotes') || 0), 0);
        
        // Get total likes received
        const likeCount = userPolls.reduce((sum, poll) => sum + (poll.get('likeCount') || 0), 0);
        
        return {
          polls: pollCount,
          votes: totalVotes,
          likes: likeCount
        };
      } catch (error) {
        console.error('Error fetching user profile stats:', error);
        return { polls: 0, votes: 0, likes: 0 };
      }
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  // Format numbers for display
  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="bg-slate-50 rounded-xl p-4"
    >
      <div className="flex items-center space-x-3 mb-3">
        <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-white font-medium text-sm">
            {user.get('username')?.charAt(0).toUpperCase() || 'U'}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-slate-900 truncate">
            {user.get('username') || 'User'}
          </div>
          <div className="text-sm text-slate-600">
            Pro Member
          </div>
        </div>
      </div>
      
      {isLoading ? (
        <div className="grid grid-cols-3 gap-2 text-center animate-pulse">
          <div className="h-6 bg-slate-200 rounded"></div>
          <div className="h-6 bg-slate-200 rounded"></div>
          <div className="h-6 bg-slate-200 rounded"></div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-lg font-bold text-slate-900">{stats.polls || 0}</div>
            <div className="text-xs text-slate-600">Polls</div>
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900">{formatNumber(stats.votes || 0)}</div>
            <div className="text-xs text-slate-600">Votes</div>
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900">{formatNumber(stats.likes || 0)}</div>
            <div className="text-xs text-slate-600">Likes</div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Sidebar;