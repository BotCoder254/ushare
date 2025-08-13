# Project Structure

## Root Directory
```
ushare/
├── public/           # Static assets served directly
├── src/              # Source code
├── node_modules/     # Dependencies (auto-generated)
├── .git/             # Git repository
├── .kiro/            # Kiro configuration and steering
├── package.json      # Project dependencies and scripts
├── package-lock.json # Dependency lock file
├── tailwind.config.js # Tailwind CSS configuration
├── README.md         # Project documentation
└── .gitignore        # Git ignore rules
```

## Source Structure (`src/`)
```
src/
├── App.js            # Main application component
├── App.test.js       # App component tests
├── index.js          # Application entry point
├── index.css         # Global styles
├── logo.svg          # React logo asset
├── reportWebVitals.js # Performance monitoring
└── setupTests.js     # Test configuration
```

## Public Assets (`public/`)
```
public/
├── index.html        # HTML template
├── favicon.ico       # Site favicon
├── logo192.png       # PWA icon (192x192)
├── logo512.png       # PWA icon (512x512)
├── manifest.json     # PWA manifest
└── robots.txt        # Search engine directives
```

## Conventions

### File Naming
- React components: PascalCase (e.g., `UserProfile.js`)
- Utility files: camelCase (e.g., `apiHelpers.js`)
- CSS files: kebab-case or match component name
- Test files: `ComponentName.test.js`

### Component Organization
- One component per file
- Export default for main component
- Named exports for utilities/helpers
- Place component-specific styles adjacent to components

### Import Order
1. React and React-related imports
2. Third-party libraries
3. Internal components and utilities
4. Styles and assets

### Styling Approach
- Tailwind CSS for utility-first styling
- Global styles in `src/index.css`
- Component-specific styles as needed
- Framer Motion for animations

### Testing
- Tests co-located with components (`Component.test.js`)
- Use React Testing Library patterns
- Focus on user behavior over implementation details