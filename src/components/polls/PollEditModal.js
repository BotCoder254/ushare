import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiPlus, FiTrash2, FiSave, FiAlertCircle } from 'react-icons/fi';
import { useAuth } from '../auth/AuthProvider';
import services from '../../services/parseService';
import { useToast } from '../common/Toast';

const { PollService } = services;

const PollEditModal = ({ isOpen, onClose, poll, onUpdate }) => {
  const { user } = useAuth();
  const { success, error: showError } = useToast();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    choices: [],
    tags: [],
    category: 'general',
    settings: {
      voteType: 'single',
      allowMultiple: false,
      allowVoteChange: false,
      anonymous: false,
      showResults: 'after_vote',
      requireAuth: true,
      expiresAt: null
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [hasVotes, setHasVotes] = useState(false);

  useEffect(() => {
    if (poll) {
      setFormData({
        title: poll.title || '',
        description: poll.description || '',
        choices: (poll.choices || []).map(choice => ({
          text: choice.text || '',
          description: choice.description || '',
          image: choice.image || null
        })),
        tags: poll.tags || [],
        category: poll.category || 'general',
        settings: {
          voteType: poll.voteType || 'single',
          allowMultiple: poll.allowMultiple || false,
          allowVoteChange: poll.allowVoteChange || false,
          anonymous: poll.anonymous || false,
          showResults: poll.showResults || 'after_vote',
          requireAuth: poll.requireAuth || true,
          expiresAt: poll.expiresAt || null
        }
      });
      
      setHasVotes(poll.totalVotes > 0);
    }
  }, [poll]);

  if (!isOpen || !poll) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSettingChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        [name]: type === 'checkbox' ? checked : value
      }
    }));
  };

  const handleChoiceChange = (index, field, value) => {
    setFormData(prev => {
      const newChoices = [...prev.choices];
      newChoices[index] = {
        ...newChoices[index],
        [field]: value
      };
      return {
        ...prev,
        choices: newChoices
      };
    });
  };

  const addChoice = () => {
    setFormData(prev => ({
      ...prev,
      choices: [...prev.choices, { text: '', description: '', image: null }]
    }));
  };

  const removeChoice = (index) => {
    if (hasVotes) {
      showError("Can't remove choices after votes have been cast");
      return;
    }
    
    setFormData(prev => {
      const newChoices = [...prev.choices];
      newChoices.splice(index, 1);
      return {
        ...prev,
        choices: newChoices
      };
    });
  };

  const handleTagsChange = (e) => {
    const tagsString = e.target.value;
    const tagsArray = tagsString.split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(Boolean);
    
    setFormData(prev => ({
      ...prev,
      tags: tagsArray
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    
    // Validate form
    if (!formData.title.trim()) {
      setFormError('Title is required');
      return;
    }
    
    if (formData.choices.length < 2) {
      setFormError('At least two choices are required');
      return;
    }
    
    if (formData.choices.some(choice => !choice.text.trim())) {
      setFormError('All choices must have text');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const updatedPoll = await PollService.updatePoll(poll.id, formData, user);
      success('Poll updated successfully!');
      
      if (onUpdate) {
        onUpdate(updatedPoll);
      }
      
      onClose();
    } catch (error) {
      setFormError(error.message || 'Failed to update poll');
      showError(error.message || 'Failed to update poll');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-8"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">
              Edit Poll
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6 max-h-[70vh] overflow-y-auto">
            {hasVotes && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex items-start space-x-3">
                <FiAlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-medium text-amber-800">Limited editing available</h3>
                  <p className="text-sm text-amber-700">
                    This poll already has votes. You can edit the title, description, and choice text,
                    but you cannot add or remove choices or change the voting type.
                  </p>
                </div>
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Title & Description */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Poll Title
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="Ask a question..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Description (Optional)
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all min-h-[80px]"
                    placeholder="Add more context to your question..."
                  />
                </div>
              </div>
              
              {/* Choices */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-3">
                  Poll Choices
                </label>
                
                <div className="space-y-3">
                  {formData.choices.map((choice, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={choice.text}
                        onChange={(e) => handleChoiceChange(index, 'text', e.target.value)}
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder={`Choice ${index + 1}`}
                      />
                      
                      <button
                        type="button"
                        onClick={() => removeChoice(index)}
                        disabled={hasVotes || formData.choices.length <= 2}
                        className="p-2 text-red-500 hover:text-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FiTrash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={addChoice}
                    disabled={hasVotes}
                    className="flex items-center space-x-2 px-4 py-2 border border-dashed border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition-all w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FiPlus className="w-4 h-4" />
                    <span>Add Choice</span>
                  </motion.button>
                </div>
              </div>
              
              {/* Tags & Category */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Tags (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.tags.join(', ')}
                    onChange={handleTagsChange}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="technology, politics, etc."
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Separate tags with commas
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  >
                    <option value="general">General</option>
                    <option value="technology">Technology</option>
                    <option value="politics">Politics</option>
                    <option value="entertainment">Entertainment</option>
                    <option value="sports">Sports</option>
                    <option value="business">Business</option>
                    <option value="health">Health</option>
                    <option value="education">Education</option>
                    <option value="lifestyle">Lifestyle</option>
                  </select>
                </div>
              </div>
              
              {/* Settings */}
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                <h3 className="font-medium text-slate-900 mb-3">Poll Settings</h3>
                
                <div className="space-y-3">
                  {!hasVotes && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Vote Type
                      </label>
                      <select
                        name="voteType"
                        value={formData.settings.voteType}
                        onChange={handleSettingChange}
                        disabled={hasVotes}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="single">Single Choice</option>
                        <option value="multiple">Multiple Choice</option>
                      </select>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="allowVoteChange"
                      name="allowVoteChange"
                      checked={formData.settings.allowVoteChange}
                      onChange={handleSettingChange}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                    <label htmlFor="allowVoteChange" className="text-sm text-slate-700">
                      Allow users to change their vote
                    </label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="anonymous"
                      name="anonymous"
                      checked={formData.settings.anonymous}
                      onChange={handleSettingChange}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                    <label htmlFor="anonymous" className="text-sm text-slate-700">
                      Anonymous voting (don't track who voted)
                    </label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="requireAuth"
                      name="requireAuth"
                      checked={formData.settings.requireAuth}
                      onChange={handleSettingChange}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                    <label htmlFor="requireAuth" className="text-sm text-slate-700">
                      Require authentication to vote
                    </label>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Show Results
                    </label>
                    <select
                      name="showResults"
                      value={formData.settings.showResults}
                      onChange={handleSettingChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    >
                      <option value="immediately">Immediately</option>
                      <option value="after_vote">After Voting</option>
                      <option value="after_close">After Poll Closes</option>
                      <option value="never">Never (Only to Creator)</option>
                    </select>
                  </div>
                </div>
              </div>
              
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {formError}
                </div>
              )}
              
              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </motion.button>
                
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={isSubmitting}
                  className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FiSave className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
                </motion.button>
              </div>
            </form>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default PollEditModal;