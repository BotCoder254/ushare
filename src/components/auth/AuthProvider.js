import React, { createContext, useContext, useState, useEffect } from 'react';
import Parse from 'parse/dist/parse.min.js';

// Initialize Parse
Parse.initialize(
  process.env.REACT_APP_PARSE_APP_ID || 'voteflow-app-id',
  process.env.REACT_APP_PARSE_JS_KEY || 'voteflow-js-key'
);
Parse.serverURL = process.env.REACT_APP_PARSE_SERVER_URL || 'http://localhost:1337/parse';

// Enable LiveQuery
Parse.liveQueryServerURL = process.env.REACT_APP_PARSE_LIVE_QUERY_URL || 'ws://localhost:1337/parse';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check if user is already logged in
    const currentUser = Parse.User.current();
    if (currentUser) {
      setUser(currentUser);
    }
    setLoading(false);
  }, []);

  const signup = async (userData) => {
    try {
      setError(null);
      setLoading(true);
      
      const user = new Parse.User();
      user.set('username', userData.username);
      user.set('email', userData.email);
      user.set('password', userData.password);
      
      if (userData.firstName) user.set('firstName', userData.firstName);
      if (userData.lastName) user.set('lastName', userData.lastName);
      
      const newUser = await user.signUp();
      setUser(newUser);
      return newUser;
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      setError(null);
      setLoading(true);
      
      const user = await Parse.User.logIn(username, password);
      setUser(user);
      return user;
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setError(null);
      await Parse.User.logOut();
      setUser(null);
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  const resetPassword = async (email) => {
    try {
      setError(null);
      await Parse.User.requestPasswordReset(email);
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {
      setError(null);
      setLoading(true);
      
      // This would require Parse OAuth configuration
      // For now, we'll simulate the flow
      throw new Error('Google OAuth not configured. Please set up Parse OAuth adapters.');
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGitHub = async () => {
    try {
      setError(null);
      setLoading(true);
      
      // This would require Parse OAuth configuration
      // For now, we'll simulate the flow
      throw new Error('GitHub OAuth not configured. Please set up Parse OAuth adapters.');
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const createAnonymousUser = () => {
    const anonymousId = localStorage.getItem('anonymousId') || 
      'anon_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('anonymousId', anonymousId);
    return anonymousId;
  };

  const mergeAnonymousUser = async (registeredUser) => {
    try {
      const anonymousId = localStorage.getItem('anonymousId');
      if (anonymousId) {
        // Here you would merge anonymous votes/polls with the registered user
        // This would be implemented in your Cloud Code
        localStorage.removeItem('anonymousId');
      }
    } catch (error) {
      console.error('Error merging anonymous user:', error);
    }
  };

  const value = {
    user,
    loading,
    error,
    signup,
    login,
    logout,
    resetPassword,
    loginWithGoogle,
    loginWithGitHub,
    createAnonymousUser,
    mergeAnonymousUser,
    clearError: () => setError(null)
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};