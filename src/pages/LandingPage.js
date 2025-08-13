import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Header from '../components/layout/Header';
import Hero from '../components/landing/Hero';
import Features from '../components/landing/Features';
import HowItWorks from '../components/landing/HowItWorks';
import Footer from '../components/landing/Footer';
import AuthModal from '../components/auth/AuthModal';
import { useAuth } from '../components/auth/AuthProvider';

const LandingPage = () => {
  const navigate = useNavigate();
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: 'login' });
  const { user, logout } = useAuth();

  const handleAuthClick = (mode) => {
    setAuthModal({ isOpen: true, mode });
  };

  const handleGetStarted = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      setAuthModal({ isOpen: true, mode: 'signup' });
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-white"
    >
      <Header 
        user={user}
        onLogout={handleLogout}
        onAuthClick={handleAuthClick}
      />
      
      <main>
        <Hero onGetStarted={handleGetStarted} />
        <Features />
        <HowItWorks />
      </main>
      
      <Footer />
      
      <AuthModal
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ ...authModal, isOpen: false })}
        initialMode={authModal.mode}
      />
    </motion.div>
  );
};

export default LandingPage;
