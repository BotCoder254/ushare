import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiSearch, 
  FiX, 
  FiFilter, 
  FiArrowLeft,
  FiHash,
  FiTrendingUp
} from 'react-icons/fi';
import services from '../../services/parseService';
import SearchFilters from './SearchFilters';

const { SearchService } = services;

const MobileSearchModal = ({ isOpen, onClose, onSearch, initialQuery = '' }) => {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    timeframe: 'any',
    category: null,
    tags: [],
    location: null
  });
  const [popularTags, setPopularTags] = useState([]);
  
  const inputRef = useRef(null);
  
  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => {
        inputRef.current.focus();
      }, 100);
    }
  }, [isOpen]);
  
  // Fetch suggestions when query changes
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }
      
      setIsLoading(true);
      try {
        const results = await SearchService.getSearchSuggestions(query);
        setSuggestions(results);
      } catch (error) {
        console.error('Error fetching suggestions:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    const debounce = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounce);
  }, [query]);
  
  // Fetch popular tags for filters
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const tags = await services.TrendingService.getTrendingTags('week', 10);
        setPopularTags(tags.map(tag => tag.name));
      } catch (err) {
        console.error('Error fetching tags:', err);
      }
    };
    
    if (isOpen) {
      fetchTags();
    }
  }, [isOpen]);
  
  const handleSearch = (e) => {
    e?.preventDefault();
    if (query.trim()) {
      onSearch(query.trim(), filters);
      onClose();
    }
  };
  
  const handleSuggestionClick = (suggestion) => {
    if (suggestion.type === 'tag') {
      setQuery(`tag:${suggestion.text}`);
      handleSearch();
    } else {
      setQuery(suggestion.text);
      handleSearch();
    }
  };
  
  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };
  
  const handleClear = () => {
    setQuery('');
    inputRef.current.focus();
  };
  
  if (!isOpen) return null;
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex flex-col"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="bg-white rounded-t-xl w-full h-full flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="border-b border-slate-200 p-3 flex items-center space-x-3">
            {showFilters ? (
              <button
                onClick={() => setShowFilters(false)}
                className="p-2 text-slate-500 hover:text-slate-700 transition-colors"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="p-2 text-slate-500 hover:text-slate-700 transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            )}
            
            {!showFilters && (
              <form onSubmit={handleSearch} className="flex-1 relative">
                <div className="relative flex items-center">
                  <FiSearch className="absolute left-3 text-slate-400 w-5 h-5" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search polls, tags, topics..."
                    className="w-full pl-10 pr-10 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="absolute right-3 text-slate-400 hover:text-slate-600"
                    >
                      <FiX className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </form>
            )}
            
            {!showFilters && (
              <button
                onClick={() => setShowFilters(true)}
                className={`p-2 rounded-full ${
                  Object.values(filters).some(v => v && (Array.isArray(v) ? v.length > 0 : true))
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <FiFilter className="w-5 h-5" />
              </button>
            )}
          </div>
          
          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {showFilters ? (
              <div className="p-4">
                <h2 className="text-lg font-medium text-slate-900 mb-4">Filters</h2>
                <SearchFilters 
                  filters={filters} 
                  onChange={handleFilterChange} 
                  popularTags={popularTags}
                />
                
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => {
                      setShowFilters(false);
                      if (query) handleSearch();
                    }}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Suggestions */}
                {suggestions.length > 0 && (
                  <div className="p-2">
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wider px-2 py-1">
                      Suggestions
                    </div>
                    <ul>
                      {suggestions.map((suggestion, index) => (
                        <li key={index}>
                          <button
                            onClick={() => handleSuggestionClick(suggestion)}
                            className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center space-x-3 rounded-lg"
                          >
                            {suggestion.type === 'tag' ? (
                              <FiHash className="text-indigo-500 w-5 h-5 flex-shrink-0" />
                            ) : (
                              <FiSearch className="text-slate-400 w-5 h-5 flex-shrink-0" />
                            )}
                            <span className="flex-1 truncate">{suggestion.text}</span>
                            {suggestion.count && (
                              <span className="text-xs text-slate-500">{suggestion.count} polls</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {/* Trending searches */}
                {!query && (
                  <div className="p-2">
                    <div className="flex items-center space-x-2 text-xs font-medium text-slate-500 uppercase tracking-wider px-2 py-1">
                      <FiTrendingUp className="w-3 h-3" />
                      <span>Trending Searches</span>
                    </div>
                    <ul>
                      {['climate change', 'technology', 'politics', 'food', 'sports'].map((term, index) => (
                        <li key={index}>
                          <button
                            onClick={() => {
                              setQuery(term);
                              handleSearch();
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center space-x-3 rounded-lg"
                          >
                            <FiSearch className="text-slate-400 w-5 h-5 flex-shrink-0" />
                            <span>{term}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
          
          {/* Footer */}
          {!showFilters && query && (
            <div className="border-t border-slate-200 p-3">
              <button
                onClick={handleSearch}
                className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2"
              >
                <FiSearch className="w-5 h-5" />
                <span>Search for "{query}"</span>
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default MobileSearchModal;