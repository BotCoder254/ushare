import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  FiFilter, 
  FiClock, 
  FiMapPin, 
  FiTag, 
  FiGrid, 
  FiX,
  FiChevronDown,
  FiChevronUp
} from 'react-icons/fi';

const timeframeOptions = [
  { id: 'any', label: 'Any time' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' }
];

const categoryOptions = [
  { id: 'all', label: 'All categories' },
  { id: 'technology', label: 'Technology' },
  { id: 'business', label: 'Business' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'sports', label: 'Sports' },
  { id: 'politics', label: 'Politics' },
  { id: 'education', label: 'Education' },
  { id: 'health', label: 'Health' },
  { id: 'lifestyle', label: 'Lifestyle' }
];

const SearchFilters = ({ filters, onChange, className = '', popularTags = [] }) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedTags, setSelectedTags] = useState(filters.tags || []);
  
  const handleTimeframeChange = (timeframe) => {
    onChange({ ...filters, timeframe });
  };
  
  const handleCategoryChange = (category) => {
    onChange({ ...filters, category: category === 'all' ? null : category });
  };
  
  const handleTagToggle = (tag) => {
    const newTags = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag];
    
    setSelectedTags(newTags);
    onChange({ ...filters, tags: newTags });
  };
  
  const handleLocationChange = (e) => {
    onChange({ ...filters, location: e.target.value || null });
  };
  
  const handleClearFilters = () => {
    setSelectedTags([]);
    onChange({
      timeframe: 'any',
      category: null,
      tags: [],
      location: null
    });
  };
  
  const hasActiveFilters = 
    filters.timeframe !== 'any' || 
    filters.category || 
    selectedTags.length > 0 || 
    filters.location;
  
  return (
    <div className={`bg-white rounded-lg border border-slate-200 ${className}`}>
      {/* Filter header */}
      <div className="p-3 flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <FiFilter className="text-slate-500 w-4 h-4" />
          <h3 className="font-medium text-slate-800">Filters</h3>
          {hasActiveFilters && (
            <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-0.5 rounded-full">
              Active
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="text-xs text-slate-500 hover:text-slate-700"
            >
              Clear all
            </button>
          )}
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-slate-500 hover:text-slate-700"
          >
            {expanded ? <FiChevronUp /> : <FiChevronDown />}
          </button>
        </div>
      </div>
      
      {/* Filter content */}
      {expanded && (
        <div className="p-4 space-y-4">
          {/* Timeframe filter */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <FiClock className="text-slate-500 w-4 h-4" />
              <h4 className="font-medium text-sm text-slate-700">Time</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {timeframeOptions.map(option => (
                <button
                  key={option.id}
                  onClick={() => handleTimeframeChange(option.id)}
                  className={`px-3 py-1 text-xs rounded-full transition-colors ${
                    filters.timeframe === option.id
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          
          {/* Category filter */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <FiGrid className="text-slate-500 w-4 h-4" />
              <h4 className="font-medium text-sm text-slate-700">Category</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {categoryOptions.map(option => (
                <button
                  key={option.id}
                  onClick={() => handleCategoryChange(option.id)}
                  className={`px-3 py-1 text-xs rounded-full transition-colors ${
                    (option.id === 'all' && !filters.category) || filters.category === option.id
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          
          {/* Tags filter */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <FiTag className="text-slate-500 w-4 h-4" />
              <h4 className="font-medium text-sm text-slate-700">Tags</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {popularTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => handleTagToggle(tag)}
                  className={`px-3 py-1 text-xs rounded-full transition-colors ${
                    selectedTags.includes(tag)
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>
          
          {/* Location filter */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <FiMapPin className="text-slate-500 w-4 h-4" />
              <h4 className="font-medium text-sm text-slate-700">Location</h4>
            </div>
            <div className="relative">
              <input
                type="text"
                value={filters.location || ''}
                onChange={handleLocationChange}
                placeholder="Enter location..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              {filters.location && (
                <button
                  onClick={() => onChange({ ...filters, location: null })}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <FiX className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Active filters display (when collapsed) */}
      {!expanded && hasActiveFilters && (
        <div className="p-3 flex flex-wrap gap-2">
          {filters.timeframe !== 'any' && (
            <div className="flex items-center space-x-1 bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-xs">
              <FiClock className="w-3 h-3" />
              <span>{timeframeOptions.find(o => o.id === filters.timeframe)?.label}</span>
              <button
                onClick={() => handleTimeframeChange('any')}
                className="text-indigo-400 hover:text-indigo-600"
              >
                <FiX className="w-3 h-3" />
              </button>
            </div>
          )}
          
          {filters.category && (
            <div className="flex items-center space-x-1 bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-xs">
              <FiGrid className="w-3 h-3" />
              <span>{categoryOptions.find(o => o.id === filters.category)?.label}</span>
              <button
                onClick={() => handleCategoryChange('all')}
                className="text-indigo-400 hover:text-indigo-600"
              >
                <FiX className="w-3 h-3" />
              </button>
            </div>
          )}
          
          {selectedTags.map(tag => (
            <div key={tag} className="flex items-center space-x-1 bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-xs">
              <FiTag className="w-3 h-3" />
              <span>#{tag}</span>
              <button
                onClick={() => handleTagToggle(tag)}
                className="text-indigo-400 hover:text-indigo-600"
              >
                <FiX className="w-3 h-3" />
              </button>
            </div>
          ))}
          
          {filters.location && (
            <div className="flex items-center space-x-1 bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-xs">
              <FiMapPin className="w-3 h-3" />
              <span>{filters.location}</span>
              <button
                onClick={() => onChange({ ...filters, location: null })}
                className="text-indigo-400 hover:text-indigo-600"
              >
                <FiX className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchFilters;