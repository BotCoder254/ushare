import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiDownload, FiShare2 } from 'react-icons/fi';
import services from '../../services/parseService';

const { QRCodeService } = services;

const QRCodeModal = ({ isOpen, onClose, pollId, pollTitle }) => {
  if (!isOpen) return null;
  
  const qrCodeUrl = QRCodeService.generatePollQRCode(pollId);
  
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = `${pollTitle.replace(/\s+/g, '-').toLowerCase()}-qrcode.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleShare = async () => {
    const pollUrl = `${window.location.origin}/poll/${pollId}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: pollTitle,
          text: `Check out this poll: ${pollTitle}`,
          url: pollUrl
        });
      } catch (error) {
        console.error('Error sharing:', error);
        // Fallback to clipboard
        copyToClipboard(pollUrl);
      }
    } else {
      // Fallback to clipboard
      copyToClipboard(pollUrl);
    }
  };
  
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        alert('Poll link copied to clipboard!');
      })
      .catch(err => {
        console.error('Failed to copy:', err);
      });
  };
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">
              Share Poll
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6 text-center">
            <h3 className="text-lg font-medium text-slate-900 mb-4">
              {pollTitle}
            </h3>
            
            <div className="bg-white p-4 rounded-lg shadow-md inline-block mb-6">
              <img 
                src={qrCodeUrl} 
                alt={`QR Code for ${pollTitle}`} 
                className="w-48 h-48 mx-auto"
              />
            </div>
            
            <p className="text-sm text-slate-600 mb-6">
              Scan this QR code to access the poll directly
            </p>
            
            <div className="flex space-x-4 justify-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDownload}
                className="flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors"
              >
                <FiDownload className="w-4 h-4" />
                <span>Download</span>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleShare}
                className="flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <FiShare2 className="w-4 h-4" />
                <span>Share Link</span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default QRCodeModal;