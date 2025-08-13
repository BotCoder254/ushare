import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiFileText, FiDownload, FiPrinter } from 'react-icons/fi';
import services from '../../services/parseService';

const { ExportService } = services;

const ExportModal = ({ isOpen, onClose, poll }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isOpen || !poll) return null;

  const handleExportCSV = async () => {
    setIsExporting(true);
    setError('');
    setSuccess('');
    
    try {
      await ExportService.exportToCSV(poll);
      setSuccess('Poll data exported to CSV successfully!');
      
      // Close modal after 2 seconds
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      setError(error.message || 'Failed to export poll data to CSV');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    setError('');
    setSuccess('');
    
    try {
      await ExportService.exportToPDF(poll);
      setSuccess('Poll data exported to PDF successfully!');
      
      // Close modal after 2 seconds
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      setError(error.message || 'Failed to export poll data to PDF');
    } finally {
      setIsExporting(false);
    }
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
              Export Poll Data
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6">
            <h3 className="text-lg font-medium text-slate-900 mb-4">
              {poll.title}
            </h3>
            
            <p className="text-slate-600 mb-6">
              Export poll data and results in your preferred format.
            </p>
            
            <div className="space-y-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleExportCSV}
                disabled={isExporting}
                className="w-full flex items-center justify-between px-4 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center space-x-3">
                  <FiFileText className="w-5 h-5 text-indigo-600" />
                  <span className="font-medium">Export as CSV</span>
                </div>
                <FiDownload className="w-5 h-5 text-slate-400" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleExportPDF}
                disabled={isExporting}
                className="w-full flex items-center justify-between px-4 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center space-x-3">
                  <FiPrinter className="w-5 h-5 text-indigo-600" />
                  <span className="font-medium">Export as PDF</span>
                </div>
                <FiDownload className="w-5 h-5 text-slate-400" />
              </motion.button>
            </div>
            
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 mt-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
              >
                {error}
              </motion.div>
            )}
            
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 mt-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm"
              >
                {success}
              </motion.div>
            )}
            
            {isExporting && (
              <div className="flex items-center justify-center mt-4">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="ml-2 text-indigo-600">Exporting...</span>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ExportModal;