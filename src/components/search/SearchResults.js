import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiThumbsUp, 
  FiMessageCircle, 
  FiUser, 
  FiTag, 
  FiCalendar,
  FiTrendingUp,
  FiAlertCircle
} from 'react-icons/fi';
import { formatTimeAgo } from '../../utils/helpers';

const SearchResults = ({ results, isLoading, error, onPollClick }) => {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-4 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-3/4 mb-3"></div>
            <div className="h-3 bg-slate-200 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-slate-200 rounded w-1/4"></div>
          </div>
        ))}
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center space-x-3">
        <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
        <p>Error loading search results: {error.message || 'Please try again'}</p>
      </div>
    );
  }
  
  if (results.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <div className="text-slate-400 mb-3">
          <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-slate-900 mb-1">No results found</h3>
        <p className="text-slate-500">Try adjusting your search or filters</p>
      </div>
    );
  }
  
  return (
    <AnimatePresence>
      <div className="space-y-4">
        {results.map((poll) => (
          <motion.div
            key={poll.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => onPollClick(poll.id)}
          >
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-medium text-slate-900 line-clamp-2">{poll.title}</h3>
                {poll.trending && (
                  <span className="bg-rose-50 text-rose-600 text-xs px-2 py-1 rounded-full flex items-center space-x-1">
                    <FiTrendingUp className="w-3 h-3" />
                    <span>Trending</span>
                  </span>
                )}
              </div>
              
              {poll.description && (
                <p className="text-slate-600 text-sm mb-3 line-clamp-2">{poll.description}</p>
              )}
              
              <div className="flex flex-wrap gap-2 mb-3">
                {poll.tags && poll.tags.map(tag => (
                  <span 
                    key={tag} 
                    className="bg-slate-100 text-slate-700 text-xs px-2 py-1 rounded-full flex items-center space-x-1"
                  >
                    <FiTag className="w-3 h-3" />
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
              
              <div className="flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <FiUser className="w-3 h-3" />
                    <span>{poll.author}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <FiCalendar className="w-3 h-3" />
                    <span>{formatTimeAgo(poll.createdAt)}</span>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-1">
                    <FiThumbsUp className="w-3 h-3" />
                    <span>{poll.likeCount || 0}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <FiMessageCircle className="w-3 h-3" />
                    <span>{poll.commentCount || 0}</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Poll stats */}
            <div className="bg-slate-50 px-4 py-2 rounded-b-lg border-t border-slate-100 text-xs text-slate-600">
              <div className="flex justify-between items-center">
                <span>{poll.totalVotes || 0} votes</span>
                {poll.expired ? (
                  <span className="text-amber-600">Closed</span>
                ) : (
                  <span className="text-emerald-600">Active</span>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </AnimatePresence>
  );
};

export default SearchResults;