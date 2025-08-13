import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import MobileSearchModal from './MobileSearchModal';

const SearchButton = ({ className = '', isMobile = false }) => {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const handleSearch = (query, filters = {}) => {
    // Build search URL with query and filters
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (filters.timeframe && filters.timeframe !== 'any') params.set('timeframe', filters.timeframe);
    if (filters.category) params.set('category', filters.category);
    if (filters.tags && filters.tags.length > 0) params.set('tags', filters.tags.join(','));
    if (filters.location) params.set('location', filters.location);
    
    navigate(`/search?${params.toString()}`);
  };
  
  if (isMobile) {
    return (
      <>
        <button
          onClick={() => setIsModalOpen(true)}
          className={`p-2 text-slate-500 hover:text-slate-700 transition-colors ${className}`}
          aria-label="Search"
        >
          <FiSearch className="w-5 h-5" />
        </button>
        
        <MobileSearchModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSearch={handleSearch}
        />
      </>
    );
  }
  
  return (
    <button
      onClick={() => navigate('/search')}
      className={`flex items-center space-x-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors ${className}`}
      aria-label="Search"
    >
      <FiSearch className="w-4 h-4 text-slate-500" />
      <span className="text-slate-600">Search</span>
    </button>
  );
};

export default SearchButton;