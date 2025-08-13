import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiPlus,
    FiX,
    FiImage,
    FiCalendar,
    FiSettings,
    FiEye,
    FiSave,
    FiMove,
    FiTrash2,
    FiUpload,
    FiCamera,
    FiHash,
    FiClock,
    FiUsers,
    FiAlertCircle,
    FiCheck,
    FiBarChart2,
    FiEdit3
} from 'react-icons/fi';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Parse from 'parse/dist/parse.min.js';
import { PollService } from '../../services/parseService';
import { useAuth } from '../auth/AuthProvider';
import { useToast, ToastContainer } from '../common/Toast';
import { SUCCESS_MESSAGES, ERROR_MESSAGES, VOTE_TYPES, POLL_SETTINGS } from '../../utils/constants';

const PollComposer = ({ isOpen, onClose, onSave }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const { toasts, success, error: showError, removeToast } = useToast();
    const [pollData, setPollData] = useState({
        title: '',
        description: '',
        choices: [
            { text: '', image: null, description: '' },
            { text: '', image: null, description: '' }
        ],
        settings: {
            voteType: VOTE_TYPES.SINGLE,
            allowMultiple: false,
            anonymous: false,
            showResults: 'after_vote',
            expiresAt: null,
            requireAuth: true,
            allowVoteChange: false,
            scheduledAt: null
        },
        tags: [],
        category: '',
        isScheduled: false
    });

    const [draggedIndex, setDraggedIndex] = useState(null);
    const [isPreview, setIsPreview] = useState(false);
    const [uploadingImages, setUploadingImages] = useState({});
    const [validationErrors, setValidationErrors] = useState({});
    const [currentStep, setCurrentStep] = useState(1);
    const fileInputRefs = useRef({});

    // Validation function
    const validatePollData = useCallback(() => {
        const errors = {};

        // Title validation
        if (!pollData.title.trim()) {
            errors.title = 'Poll title is required';
        } else if (pollData.title.length > POLL_SETTINGS.MAX_TITLE_LENGTH) {
            errors.title = `Title must be less than ${POLL_SETTINGS.MAX_TITLE_LENGTH} characters`;
        }

        // Description validation
        if (pollData.description.length > POLL_SETTINGS.MAX_DESCRIPTION_LENGTH) {
            errors.description = `Description must be less than ${POLL_SETTINGS.MAX_DESCRIPTION_LENGTH} characters`;
        }

        // Choices validation
        const validChoices = pollData.choices.filter(choice => choice.text.trim());
        if (validChoices.length < POLL_SETTINGS.MIN_CHOICES) {
            errors.choices = `At least ${POLL_SETTINGS.MIN_CHOICES} choices are required`;
        } else if (validChoices.length > POLL_SETTINGS.MAX_CHOICES) {
            errors.choices = `Maximum ${POLL_SETTINGS.MAX_CHOICES} choices allowed`;
        }

        // Individual choice validation
        pollData.choices.forEach((choice, index) => {
            if (choice.text.length > POLL_SETTINGS.MAX_CHOICE_LENGTH) {
                errors[`choice_${index}`] = `Choice must be less than ${POLL_SETTINGS.MAX_CHOICE_LENGTH} characters`;
            }
        });

        // Expiry date validation
        if (pollData.settings.expiresAt) {
            const expiryDate = new Date(pollData.settings.expiresAt);
            if (expiryDate <= new Date()) {
                errors.expiresAt = 'Expiry date must be in the future';
            }
        }

        // Scheduled date validation
        if (pollData.isScheduled && pollData.settings.scheduledAt) {
            const scheduledDate = new Date(pollData.settings.scheduledAt);
            if (scheduledDate <= new Date()) {
                errors.scheduledAt = 'Scheduled date must be in the future';
            }
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    }, [pollData]);

    // Image upload function
    const uploadImage = async (file, choiceIndex) => {
        if (!file) return null;

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            showError('Please upload a valid image file (JPEG, PNG, GIF, or WebP)');
            return null;
        }

        // Validate file size (5MB limit)
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            showError('Image size must be less than 5MB');
            return null;
        }

        setUploadingImages(prev => ({ ...prev, [choiceIndex]: true }));

        try {
            // Create Parse File
            const parseFile = new Parse.File(file.name, file);
            const savedFile = await parseFile.save();

            setUploadingImages(prev => ({ ...prev, [choiceIndex]: false }));
            return savedFile.url();
        } catch (error) {
            setUploadingImages(prev => ({ ...prev, [choiceIndex]: false }));
            showError('Failed to upload image');
            console.error('Image upload error:', error);
            return null;
        }
    };

    // Handle image selection
    const handleImageSelect = async (choiceIndex, file) => {
        const imageUrl = await uploadImage(file, choiceIndex);
        if (imageUrl) {
            const newChoices = [...pollData.choices];
            newChoices[choiceIndex].image = imageUrl;
            setPollData(prev => ({ ...prev, choices: newChoices }));
            success('Image uploaded successfully!');
        }
    };

    // Remove image
    const removeImage = (choiceIndex) => {
        const newChoices = [...pollData.choices];
        newChoices[choiceIndex].image = null;
        setPollData(prev => ({ ...prev, choices: newChoices }));
    };

    // Mutation for creating polls
    const createPollMutation = useMutation({
        mutationFn: async (pollData) => {
            if (!user) throw new Error('Authentication required');
            return await PollService.createPoll(pollData, user);
        },
        onSuccess: (newPoll) => {
            success(SUCCESS_MESSAGES.POLL_CREATED);

            // Update polls cache
            queryClient.invalidateQueries(['polls']);

            // Call the original onSave callback if provided
            if (onSave) {
                onSave(newPoll);
            }

            // Reset form
            setPollData({
                title: '',
                description: '',
                choices: [
                    { text: '', image: null, description: '' },
                    { text: '', image: null, description: '' }
                ],
                settings: {
                    voteType: VOTE_TYPES.SINGLE,
                    allowMultiple: false,
                    anonymous: false,
                    showResults: 'after_vote',
                    expiresAt: null,
                    requireAuth: true,
                    allowVoteChange: false,
                    scheduledAt: null
                },
                tags: [],
                category: '',
                isScheduled: false
            });
            setValidationErrors({});
            setCurrentStep(1);
        },
        onError: (error) => {
            showError(error.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Poll creation error:', error);
        }
    });
    
    // Mutation for saving drafts
    const saveDraftMutation = useMutation({
        mutationFn: async (pollData) => {
            if (!user) throw new Error('Authentication required');
            return await PollService.saveDraft(pollData, user);
        },
        onSuccess: (draftPoll) => {
            success('Poll saved as draft');

            // Update drafts cache
            queryClient.invalidateQueries(['draft-polls']);

            // Close the composer
            onClose();
        },
        onError: (error) => {
            showError(error.message || ERROR_MESSAGES.SERVER_ERROR);
            console.error('Draft save error:', error);
        }
    });



    const handleChoiceChange = (index, field, value) => {
        const newChoices = [...pollData.choices];
        newChoices[index] = { ...newChoices[index], [field]: value };
        setPollData(prev => ({
            ...prev,
            choices: newChoices
        }));

        // Clear validation error for this choice
        if (validationErrors[`choice_${index}`]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[`choice_${index}`];
                return newErrors;
            });
        }
    };

    const addChoice = () => {
        if (pollData.choices.length < POLL_SETTINGS.MAX_CHOICES) {
            setPollData(prev => ({
                ...prev,
                choices: [...prev.choices, { text: '', image: null, description: '' }]
            }));
        }
    };

    const removeChoice = (index) => {
        if (pollData.choices.length > POLL_SETTINGS.MIN_CHOICES) {
            const newChoices = pollData.choices.filter((_, i) => i !== index);
            setPollData(prev => ({
                ...prev,
                choices: newChoices
            }));

            // Clear validation error for this choice
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[`choice_${index}`];
                return newErrors;
            });
        }
    };

    const handleDragStart = (e, index) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.outerHTML);
        e.target.style.opacity = '0.5';
    };

    const handleDragEnd = (e) => {
        e.target.style.opacity = '1';
        setDraggedIndex(null);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e, dropIndex) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === dropIndex) return;

        const newChoices = [...pollData.choices];
        const draggedChoice = newChoices[draggedIndex];
        newChoices.splice(draggedIndex, 1);
        newChoices.splice(dropIndex, 0, draggedChoice);

        setPollData(prev => ({
            ...prev,
            choices: newChoices
        }));
        setDraggedIndex(null);
    };

    const handleSettingChange = (setting, value) => {
        setPollData(prev => ({
            ...prev,
            settings: {
                ...prev.settings,
                [setting]: value
            }
        }));
    };

    const handleSave = async () => {
        if (!validatePollData()) {
            showError('Please fix the validation errors before saving');
            return;
        }

        try {
            // Transform choices to the expected format
            const transformedPollData = {
                ...pollData,
                choices: pollData.choices
                    .filter(choice => choice.text.trim())
                    .map(choice => choice.text.trim())
            };

            await createPollMutation.mutateAsync(transformedPollData);
            onClose();
        } catch (error) {
            // Error is handled in the mutation
        }
    };
    
    const handleSaveDraft = async () => {
        // For drafts, we only require a title
        if (!pollData.title.trim()) {
            showError('Please provide a title for your draft');
            return;
        }

        try {
            await saveDraftMutation.mutateAsync(pollData);
        } catch (error) {
            // Error is handled in the mutation
        }
    };

    // Handle input changes with validation
    const handleInputChange = (field, value) => {
        setPollData(prev => ({
            ...prev,
            [field]: value
        }));

        // Clear validation error for this field
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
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
                        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-slate-200">
                            <div className="flex items-center space-x-4">
                                <h2 className="text-2xl font-bold text-slate-900">
                                    {isPreview ? 'Preview Poll' : 'Create New Poll'}
                                </h2>
                                <div className="flex items-center space-x-2">
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => setIsPreview(!isPreview)}
                                        className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${isPreview
                                            ? 'bg-indigo-100 text-indigo-700'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                            }`}
                                    >
                                        <FiEye className="w-4 h-4" />
                                        <span>Preview</span>
                                    </motion.button>
                                </div>
                            </div>

                            <div className="flex items-center space-x-3">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={handleSaveDraft}
                                    disabled={!pollData.title.trim() || saveDraftMutation.isLoading}
                                    className="flex items-center space-x-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <FiEdit3 className="w-4 h-4" />
                                    <span>{saveDraftMutation.isLoading ? 'Saving...' : 'Save as Draft'}</span>
                                </motion.button>
                                
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={handleSave}
                                    disabled={!pollData.title.trim() || pollData.choices.filter(c => c.text.trim()).length < 2 || createPollMutation.isLoading}
                                    className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <FiSave className="w-4 h-4" />
                                    <span>{createPollMutation.isLoading ? 'Creating...' : 'Create Poll'}</span>
                                </motion.button>

                                <button
                                    onClick={onClose}
                                    className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    <FiX className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex h-[calc(90vh-80px)]">
                            {!isPreview ? (
                                /* Composer Form */
                                <div className="flex-1 p-6 overflow-y-auto">
                                    <div className="space-y-6">
                                        {/* Title */}
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                                Poll Title *
                                            </label>
                                            <input
                                                type="text"
                                                value={pollData.title}
                                                onChange={(e) => handleInputChange('title', e.target.value)}
                                                placeholder="What's your question?"
                                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-lg"
                                                maxLength={200}
                                            />
                                            <div className="text-right text-xs text-slate-500 mt-1">
                                                {pollData.title.length}/200
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                                Description (Optional)
                                            </label>
                                            <textarea
                                                value={pollData.description}
                                                onChange={(e) => handleInputChange('description', e.target.value)}
                                                placeholder="Add more context to your poll..."
                                                rows={3}
                                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                                                maxLength={500}
                                            />
                                            <div className="text-right text-xs text-slate-500 mt-1">
                                                {pollData.description.length}/500
                                            </div>
                                        </div>

                                        {/* Choices */}
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <label className="block text-sm font-medium text-slate-700">
                                                    Poll Options *
                                                </label>
                                                <span className="text-xs text-slate-500">
                                                    {pollData.choices.filter(c => c.text.trim()).length}/{POLL_SETTINGS.MAX_CHOICES} options
                                                </span>
                                            </div>

                                            {validationErrors.choices && (
                                                <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center space-x-2">
                                                    <FiAlertCircle className="w-4 h-4" />
                                                    <span>{validationErrors.choices}</span>
                                                </div>
                                            )}

                                            <div className="space-y-4">
                                                <AnimatePresence>
                                                    {pollData.choices.map((choice, index) => (
                                                        <motion.div
                                                            key={index}
                                                            initial={{ opacity: 0, y: 20 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -20 }}
                                                            layout
                                                            className={`group border-2 rounded-xl p-4 transition-all ${draggedIndex === index
                                                                ? 'border-indigo-300 bg-indigo-50'
                                                                : 'border-slate-200 hover:border-slate-300'
                                                                }`}
                                                            draggable
                                                            onDragStart={(e) => handleDragStart(e, index)}
                                                            onDragEnd={handleDragEnd}
                                                            onDragOver={handleDragOver}
                                                            onDrop={(e) => handleDrop(e, index)}
                                                        >
                                                            <div className="flex items-start space-x-3">
                                                                {/* Drag Handle */}
                                                                <div className="cursor-move text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity pt-3">
                                                                    <FiMove className="w-4 h-4" />
                                                                </div>

                                                                {/* Choice Content */}
                                                                <div className="flex-1 space-y-3">
                                                                    {/* Main Text Input */}
                                                                    <div>
                                                                        <input
                                                                            type="text"
                                                                            value={choice.text}
                                                                            onChange={(e) => handleChoiceChange(index, 'text', e.target.value)}
                                                                            placeholder={`Option ${index + 1}`}
                                                                            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${validationErrors[`choice_${index}`]
                                                                                ? 'border-red-300 bg-red-50'
                                                                                : 'border-slate-300'
                                                                                }`}
                                                                            maxLength={POLL_SETTINGS.MAX_CHOICE_LENGTH}
                                                                            aria-label={`Poll option ${index + 1}`}
                                                                        />
                                                                        <div className="flex items-center justify-between mt-1">
                                                                            {validationErrors[`choice_${index}`] && (
                                                                                <span className="text-xs text-red-600 flex items-center space-x-1">
                                                                                    <FiAlertCircle className="w-3 h-3" />
                                                                                    <span>{validationErrors[`choice_${index}`]}</span>
                                                                                </span>
                                                                            )}
                                                                            <span className="text-xs text-slate-500 ml-auto">
                                                                                {choice.text.length}/{POLL_SETTINGS.MAX_CHOICE_LENGTH}
                                                                            </span>
                                                                        </div>
                                                                    </div>

                                                                    {/* Description Input */}
                                                                    <input
                                                                        type="text"
                                                                        value={choice.description}
                                                                        onChange={(e) => handleChoiceChange(index, 'description', e.target.value)}
                                                                        placeholder="Optional description..."
                                                                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                                                        maxLength={200}
                                                                    />

                                                                    {/* Image Upload */}
                                                                    <div className="flex items-center space-x-3">
                                                                        {choice.image ? (
                                                                            <div className="relative">
                                                                                <img
                                                                                    src={choice.image}
                                                                                    alt={`Option ${index + 1}`}
                                                                                    className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                                                                                />
                                                                                <button
                                                                                    onClick={() => removeImage(index)}
                                                                                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                                                                                >
                                                                                    <FiX className="w-3 h-3" />
                                                                                </button>
                                                                            </div>
                                                                        ) : (
                                                                            <div className="flex items-center space-x-2">
                                                                                <input
                                                                                    ref={el => fileInputRefs.current[index] = el}
                                                                                    type="file"
                                                                                    accept="image/*"
                                                                                    onChange={(e) => {
                                                                                        const file = e.target.files[0];
                                                                                        if (file) handleImageSelect(index, file);
                                                                                    }}
                                                                                    className="hidden"
                                                                                />
                                                                                <motion.button
                                                                                    whileHover={{ scale: 1.05 }}
                                                                                    whileTap={{ scale: 0.95 }}
                                                                                    type="button"
                                                                                    onClick={() => fileInputRefs.current[index]?.click()}
                                                                                    disabled={uploadingImages[index]}
                                                                                    className="flex items-center space-x-2 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                                                                                >
                                                                                    {uploadingImages[index] ? (
                                                                                        <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                                                                    ) : (
                                                                                        <FiImage className="w-4 h-4" />
                                                                                    )}
                                                                                    <span>Add Image</span>
                                                                                </motion.button>

                                                                                {/* Camera button for mobile */}
                                                                                <motion.button
                                                                                    whileHover={{ scale: 1.05 }}
                                                                                    whileTap={{ scale: 0.95 }}
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        const input = fileInputRefs.current[index];
                                                                                        if (input) {
                                                                                            input.setAttribute('capture', 'environment');
                                                                                            input.click();
                                                                                        }
                                                                                    }}
                                                                                    className="flex items-center space-x-2 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors md:hidden"
                                                                                >
                                                                                    <FiCamera className="w-4 h-4" />
                                                                                </motion.button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Remove Button */}
                                                                {pollData.choices.length > POLL_SETTINGS.MIN_CHOICES && (
                                                                    <motion.button
                                                                        whileHover={{ scale: 1.1 }}
                                                                        whileTap={{ scale: 0.9 }}
                                                                        onClick={() => removeChoice(index)}
                                                                        className="p-2 text-red-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                                                                        aria-label={`Remove option ${index + 1}`}
                                                                    >
                                                                        <FiTrash2 className="w-4 h-4" />
                                                                    </motion.button>
                                                                )}
                                                            </div>
                                                        </motion.div>
                                                    ))}
                                                </AnimatePresence>
                                            </div>

                                            {/* Add Choice Button */}
                                            {pollData.choices.length < POLL_SETTINGS.MAX_CHOICES && (
                                                <motion.button
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={addChoice}
                                                    className="flex items-center justify-center space-x-2 w-full px-4 py-4 border-2 border-dashed border-slate-300 rounded-xl text-slate-600 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all mt-4"
                                                >
                                                    <FiPlus className="w-5 h-5" />
                                                    <span className="font-medium">Add Another Option</span>
                                                </motion.button>
                                            )}
                                        </div>

                                        {/* Category and Tags */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {/* Category */}
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                                    Category
                                                </label>
                                                <select
                                                    value={pollData.category}
                                                    onChange={(e) => handleInputChange('category', e.target.value)}
                                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                >
                                                    <option value="">Select a category</option>
                                                    <option value="general">General</option>
                                                    <option value="technology">Technology</option>
                                                    <option value="business">Business</option>
                                                    <option value="entertainment">Entertainment</option>
                                                    <option value="sports">Sports</option>
                                                    <option value="politics">Politics</option>
                                                    <option value="education">Education</option>
                                                    <option value="health">Health</option>
                                                    <option value="lifestyle">Lifestyle</option>
                                                    <option value="other">Other</option>
                                                </select>
                                            </div>

                                            {/* Tags */}
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                                    Tags
                                                </label>
                                                <div className="relative">
                                                    <FiHash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                                                    <input
                                                        type="text"
                                                        placeholder="Add tags separated by commas"
                                                        value={pollData.tags.join(', ')}
                                                        onChange={(e) => {
                                                            const tags = e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag);
                                                            handleInputChange('tags', tags);
                                                        }}
                                                        className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                    />
                                                </div>
                                                <div className="text-xs text-slate-500 mt-1">
                                                    Help people discover your poll with relevant tags
                                                </div>
                                            </div>
                                        </div>

                                        {/* Scheduling */}
                                        <div className="border-t border-slate-200 pt-6">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center space-x-2">
                                                    <FiClock className="w-5 h-5 text-slate-600" />
                                                    <h3 className="text-lg font-medium text-slate-900">Scheduling</h3>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={pollData.isScheduled}
                                                        onChange={(e) => handleInputChange('isScheduled', e.target.checked)}
                                                        className="sr-only peer"
                                                    />
                                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                                </label>
                                            </div>

                                            {pollData.isScheduled && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="space-y-4"
                                                >
                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                                            Publish Date & Time
                                                        </label>
                                                        <input
                                                            type="datetime-local"
                                                            value={pollData.settings.scheduledAt || ''}
                                                            onChange={(e) => handleSettingChange('scheduledAt', e.target.value)}
                                                            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${validationErrors.scheduledAt ? 'border-red-300 bg-red-50' : 'border-slate-300'
                                                                }`}
                                                        />
                                                        {validationErrors.scheduledAt && (
                                                            <span className="text-xs text-red-600 flex items-center space-x-1 mt-1">
                                                                <FiAlertCircle className="w-3 h-3" />
                                                                <span>{validationErrors.scheduledAt}</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </div>

                                        {/* Settings */}
                                        <div className="border-t border-slate-200 pt-6">
                                            <div className="flex items-center space-x-2 mb-4">
                                                <FiSettings className="w-5 h-5 text-slate-600" />
                                                <h3 className="text-lg font-medium text-slate-900">Poll Settings</h3>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {/* Vote Type */}
                                                <div className="p-4 bg-slate-50 rounded-lg md:col-span-2">
                                                    <div className="font-medium text-slate-900 mb-2">Vote Type</div>
                                                    <select
                                                        value={pollData.settings.voteType}
                                                        onChange={(e) => {
                                                            handleSettingChange('voteType', e.target.value);
                                                            // Auto-set allowMultiple based on vote type
                                                            if (e.target.value === VOTE_TYPES.MULTIPLE) {
                                                                handleSettingChange('allowMultiple', true);
                                                            } else if (e.target.value === VOTE_TYPES.SINGLE) {
                                                                handleSettingChange('allowMultiple', false);
                                                            }
                                                        }}
                                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                    >
                                                        <option value={VOTE_TYPES.SINGLE}>Single Choice</option>
                                                        <option value={VOTE_TYPES.MULTIPLE}>Multiple Choice</option>
                                                        <option value={VOTE_TYPES.RANKED}>Ranked Choice</option>
                                                        <option value={VOTE_TYPES.WEIGHTED}>Weighted Voting</option>
                                                        <option value={VOTE_TYPES.DELEGATED}>Delegated Voting</option>
                                                    </select>
                                                    <div className="text-xs text-slate-500 mt-1">
                                                        {pollData.settings.voteType === VOTE_TYPES.SINGLE && 'Users can select only one option'}
                                                        {pollData.settings.voteType === VOTE_TYPES.MULTIPLE && 'Users can select multiple options'}
                                                        {pollData.settings.voteType === VOTE_TYPES.RANKED && 'Users rank options in order of preference'}
                                                        {pollData.settings.voteType === VOTE_TYPES.WEIGHTED && 'Users assign weights to options'}
                                                        {pollData.settings.voteType === VOTE_TYPES.DELEGATED && 'Users can delegate their vote to others'}
                                                    </div>
                                                </div>

                                                {/* Allow Vote Change */}
                                                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                                                    <div>
                                                        <div className="font-medium text-slate-900">Allow Vote Changes</div>
                                                        <div className="text-sm text-slate-600">Let users change their vote after submitting</div>
                                                    </div>
                                                    <label className="relative inline-flex items-center cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={pollData.settings.allowVoteChange}
                                                            onChange={(e) => handleSettingChange('allowVoteChange', e.target.checked)}
                                                            className="sr-only peer"
                                                        />
                                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                                    </label>
                                                </div>

                                                {/* Anonymous */}
                                                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                                                    <div>
                                                        <div className="font-medium text-slate-900">Anonymous Voting</div>
                                                        <div className="text-sm text-slate-600">Hide voter identities</div>
                                                    </div>
                                                    <label className="relative inline-flex items-center cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={pollData.settings.anonymous}
                                                            onChange={(e) => handleSettingChange('anonymous', e.target.checked)}
                                                            className="sr-only peer"
                                                        />
                                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                                    </label>
                                                </div>

                                                {/* Show Results */}
                                                <div className="p-4 bg-slate-50 rounded-lg">
                                                    <div className="font-medium text-slate-900 mb-2">Show Results</div>
                                                    <select
                                                        value={pollData.settings.showResults}
                                                        onChange={(e) => handleSettingChange('showResults', e.target.value)}
                                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                    >
                                                        <option value="after_vote">After voting</option>
                                                        <option value="immediately">Immediately</option>
                                                        <option value="after_close">After poll closes</option>
                                                        <option value="never">Never (creator only)</option>
                                                    </select>
                                                </div>

                                                {/* Expiry */}
                                                <div className="p-4 bg-slate-50 rounded-lg">
                                                    <div className="font-medium text-slate-900 mb-2">Poll Duration</div>
                                                    <div className="flex items-center space-x-2">
                                                        <FiCalendar className="w-4 h-4 text-slate-600" />
                                                        <input
                                                            type="datetime-local"
                                                            value={pollData.settings.expiresAt || ''}
                                                            onChange={(e) => handleSettingChange('expiresAt', e.target.value)}
                                                            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* Preview */
                                <div className="flex-1 p-6 overflow-y-auto bg-slate-50">
                                    <div className="max-w-2xl mx-auto">
                                        <div className="bg-white rounded-2xl shadow-lg p-6">
                                            {/* Poll Header */}
                                            <div className="mb-6">
                                                <div className="flex items-center justify-between mb-3">
                                                    <h3 className="text-2xl font-bold text-slate-900">
                                                        {pollData.title || 'Your poll title will appear here'}
                                                    </h3>
                                                    {pollData.category && (
                                                        <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium">
                                                            {pollData.category}
                                                        </span>
                                                    )}
                                                </div>

                                                {pollData.description && (
                                                    <p className="text-slate-600 mb-4">{pollData.description}</p>
                                                )}

                                                {pollData.tags.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 mb-4">
                                                        {pollData.tags.map((tag, index) => (
                                                            <span key={index} className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-sm">
                                                                #{tag}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Poll Choices */}
                                            <div className="space-y-3 mb-6">
                                                {pollData.choices.filter(c => c.text.trim()).map((choice, index) => (
                                                    <motion.div
                                                        key={index}
                                                        whileHover={{ scale: 1.01 }}
                                                        className="flex items-center p-4 border-2 border-slate-200 rounded-xl hover:border-indigo-300 transition-colors cursor-pointer"
                                                    >
                                                        <div className={`w-4 h-4 border-2 border-slate-300 mr-3 flex-shrink-0 ${pollData.settings.voteType === VOTE_TYPES.MULTIPLE ? 'rounded' : 'rounded-full'
                                                            }`}></div>

                                                        <div className="flex-1">
                                                            <div className="font-medium text-slate-900">{choice.text}</div>
                                                            {choice.description && (
                                                                <div className="text-sm text-slate-600 mt-1">{choice.description}</div>
                                                            )}
                                                        </div>

                                                        {choice.image && (
                                                            <img
                                                                src={choice.image}
                                                                alt={choice.text}
                                                                className="w-12 h-12 object-cover rounded-lg ml-3"
                                                            />
                                                        )}
                                                    </motion.div>
                                                ))}
                                            </div>

                                            {/* Poll Info */}
                                            <div className="border-t border-slate-200 pt-4">
                                                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                                                    <div className="flex items-center space-x-1">
                                                        <FiUsers className="w-4 h-4" />
                                                        <span>{pollData.settings.voteType.replace('_', ' ')}</span>
                                                    </div>

                                                    <div className="flex items-center space-x-1">
                                                        <FiEye className="w-4 h-4" />
                                                        <span>{pollData.settings.anonymous ? 'Anonymous' : 'Public'}</span>
                                                    </div>

                                                    <div className="flex items-center space-x-1">
                                                        <FiBarChart2 className="w-4 h-4" />
                                                        <span>Results {pollData.settings.showResults.replace('_', ' ')}</span>
                                                    </div>

                                                    {pollData.settings.allowVoteChange && (
                                                        <div className="flex items-center space-x-1">
                                                            <FiCheck className="w-4 h-4" />
                                                            <span>Changes allowed</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {(pollData.settings.expiresAt || pollData.isScheduled) && (
                                                    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mt-2">
                                                        {pollData.isScheduled && pollData.settings.scheduledAt && (
                                                            <div className="flex items-center space-x-1">
                                                                <FiClock className="w-4 h-4" />
                                                                <span>Scheduled: {new Date(pollData.settings.scheduledAt).toLocaleString()}</span>
                                                            </div>
                                                        )}

                                                        {pollData.settings.expiresAt && (
                                                            <div className="flex items-center space-x-1">
                                                                <FiCalendar className="w-4 h-4" />
                                                                <span>Expires: {new Date(pollData.settings.expiresAt).toLocaleString()}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            </AnimatePresence>
        </>
    );
};

export default PollComposer;