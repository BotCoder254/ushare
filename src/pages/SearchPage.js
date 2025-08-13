import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiSearch, FiTrendingUp, FiRefreshCw } from 'react-icons/fi';
import SearchBar from '../components/search/SearchBar';
import SearchFilters from '../components/search/SearchFilters';
import SearchResults from '../components/search/SearchResults';
import services from '../services/parseService';
import { useAuth } from '../components/auth/AuthProvider';
import Sidebar from '../components/layout/Sidebar';
import TrendingColumn from '../components/layout/TrendingColumn';

const { SearchService, TrendingService } = services;

const SearchPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [searchParams] = useState(new URLSearchParams(location.search));
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState({
    timeframe: searchParams.get('timeframe') || 'any',
    category: searchParams.get('category') || null,
    tags: searchParams.get('tags') ? searchParams.get('tags').split(',') : [],
    location: searchParams.get('location') || null
  });
  
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [popularTags, setPopularTags] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [showRecommendations, setShowRecommendations] = useState(!query);
  
  // Fetch search results when query or filters change
  useEffect(() => {
    const fetchResults = async () => {
      if (!query && !filters.category && !filters.tags.length && !filters.location) {
        setShowRecommendations(true);
        return;
      }
      
      setShowRecommendations(false);
      setIsLoading(true);
      setError(null);
      
      try {
        const searchResults = await SearchService.searchPolls({
          query,
          filters,
          page: 0,
          limit: 20,
          user
        });
        
        setResults(searchResults);
      } catch (err) {
        console.error('Search error:', err);
        setError(err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchResults();
    
    // Update URL with search params
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (filters.timeframe !== 'any') params.set('timeframe', filters.timeframe);
    if (filters.category) params.set('category', filters.category);
    if (filters.tags.length > 0) params.set('tags', filters.tags.join(','));
    if (filters.location) params.set('location', filters.location);
    
    const newUrl = `${location.pathname}?${params.toString()}`;
    navigate(newUrl, { replace: true });
  }, [query, filters, user, navigate, location.pathname]);
  
  // Fetch popular tags for filters
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const tags = await TrendingService.getTrendingTags('week', 10);
        setPopularTags(tags.map(tag => tag.name));
      } catch (err) {
        console.error('Error fetching tags:', err);
      }
    };
    
    fetchTags();
  }, []);
  
  // Fetch personalized recommendations
  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!showRecommendations) return;
      
      try {
        const recs = await SearchService.getPersonalizedRecommendations(user, 5);
        setRecommendations(recs);
      } catch (err) {
        console.error('Error fetching recommendations:', err);
      }
    };
    
    fetchRecommendations();
  }, [showRecommendations, user]);
  
  const handleSearch = (newQuery) => {
    setQuery(newQuery);
  };
  
  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };
  
  const handlePollClick = (pollId) => {
    navigate(`/polls/${pollId}`);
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
          <div className="max-w-2xl mx-auto p-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Search Polls</h1>
              <p className="text-slate-600">Find polls by topic, tag, or keyword</p>
            </div>
            
            <div className="space-y-6">
              {/* Search bar */}
              <SearchBar 
                onSearch={handleSearch} 
                initialQuery={query} 
                className="mb-4"
              />
              
              {/* Filters */}
              <div className="mb-6">
                <SearchFilters 
                  filters={filters} 
                  onChange={handleFilterChange} 
                  popularTags={popularTags}
                />
              </div>
              
              {/* Search results or recommendations */}
              {showRecommendations ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <FiTrendingUp className="text-indigo-500 w-5 h-5" />
                      <h2 className="text-lg font-medium text-slate-900">Recommended for you</h2>
                    </div>
                    <button 
                      onClick={() => {
                        SearchService.getPersonalizedRecommendations(user, 5)
                          .then(setRecommendations)
                          .catch(console.error);
                      }}
                      className="text-indigo-600 hover:text-indigo-800 text-sm flex items-center space-x-1"
                    >
                      <FiRefreshCw className="w-4 h-4" />
                      <span>Refresh</span>
                    </button>
                  </div>
                  
                  <SearchResults 
                    results={recommendations} 
                    isLoading={isLoading && showRecommendations} 
                    error={error} 
                    onPollClick={handlePollClick}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <FiSearch className="text-slate-500 w-5 h-5" />
                      <h2 className="text-lg font-medium text-slate-900">
                        {isLoading ? 'Searching...' : `Results for "${query}"`}
                      </h2>
                    </div>
                    <span className="text-slate-500 text-sm">
                      {!isLoading && `${results.length} results`}
                    </span>
                  </div>
                  
                  <SearchResults 
                    results={results} 
                    isLoading={isLoading && !showRecommendations} 
                    error={error} 
                    onPollClick={handlePollClick}
                  />
                </div>
              )}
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

export default SearchPage;