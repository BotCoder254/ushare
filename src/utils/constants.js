// API Constants
export const API_ENDPOINTS = {
  POLLS: '/polls',
  VOTES: '/votes',
  USERS: '/users',
  COMMENTS: '/comments'
};

// Poll Settings
export const POLL_SETTINGS = {
  MAX_CHOICES: 10,
  MIN_CHOICES: 2,
  MAX_TITLE_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_CHOICE_LENGTH: 100,
  MAX_IMAGE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
};

// Vote Types
export const VOTE_TYPES = {
  SINGLE: 'single',
  MULTIPLE: 'multiple',
  RANKED: 'ranked',
  WEIGHTED: 'weighted',
  DELEGATED: 'delegated'
};

// Poll Status
export const POLL_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  CLOSED: 'closed',
  ARCHIVED: 'archived'
};

// Result Visibility
export const RESULT_VISIBILITY = {
  AFTER_VOTE: 'after_vote',
  IMMEDIATELY: 'immediately',
  AFTER_CLOSE: 'after_close',
  NEVER: 'never'
};

// Time Periods
export const TIME_PERIODS = {
  HOUR: 'hour',
  DAY: 'day',
  WEEK: 'week',
  MONTH: 'month',
  ALL_TIME: 'all_time'
};

// Notification Types
export const NOTIFICATION_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info'
};

// Local Storage Keys
export const STORAGE_KEYS = {
  ANONYMOUS_ID: 'voteflow_anonymous_id',
  THEME: 'voteflow_theme',
  SIDEBAR_COLLAPSED: 'voteflow_sidebar_collapsed'
};

// Animation Durations
export const ANIMATION_DURATION = {
  FAST: 0.2,
  NORMAL: 0.3,
  SLOW: 0.5
};

// Breakpoints (matching Tailwind)
export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536
};

// Colors
export const COLORS = {
  PRIMARY: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a'
  },
  SECONDARY: {
    50: '#faf5ff',
    100: '#f3e8ff',
    200: '#e9d5ff',
    300: '#d8b4fe',
    400: '#c084fc',
    500: '#a855f7',
    600: '#9333ea',
    700: '#7c3aed',
    800: '#6b21a8',
    900: '#581c87'
  }
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You need to be logged in to perform this action.',
  FORBIDDEN: 'You don\'t have permission to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  SERVER_ERROR: 'Something went wrong on our end. Please try again later.',
  POLL_EXPIRED: 'This poll has expired and is no longer accepting votes.',
  ALREADY_VOTED: 'You have already voted in this poll.',
  INVALID_CHOICE: 'Please select a valid option.',
  TITLE_REQUIRED: 'Poll title is required.',
  CHOICES_REQUIRED: 'At least 2 choices are required.',
  CHOICE_TOO_LONG: `Choice text cannot exceed ${POLL_SETTINGS.MAX_CHOICE_LENGTH} characters.`,
  TITLE_TOO_LONG: `Title cannot exceed ${POLL_SETTINGS.MAX_TITLE_LENGTH} characters.`,
  DESCRIPTION_TOO_LONG: `Description cannot exceed ${POLL_SETTINGS.MAX_DESCRIPTION_LENGTH} characters.`
};

// Success Messages
export const SUCCESS_MESSAGES = {
  POLL_CREATED: 'Poll created successfully!',
  VOTE_CAST: 'Your vote has been recorded!',
  POLL_UPDATED: 'Poll updated successfully!',
  POLL_DELETED: 'Poll deleted successfully!',
  PROFILE_UPDATED: 'Profile updated successfully!',
  PASSWORD_RESET: 'Password reset email sent!',
  ACCOUNT_CREATED: 'Account created successfully!',
  POLL_LIKED: 'Poll liked!',
  POLL_UNLIKED: 'Poll unliked!',
  POLL_SHARED: 'Poll shared successfully!',
  LINK_COPIED: 'Link copied to clipboard!'
};

// Feature Flags
export const FEATURES = {
  SOCIAL_LOGIN: true,
  ANONYMOUS_VOTING: true,
  POLL_SCHEDULING: true,
  ADVANCED_ANALYTICS: true,
  REAL_TIME_UPDATES: true,
  POLL_TEMPLATES: false,
  AI_SUGGESTIONS: false
};