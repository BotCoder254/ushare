# Technology Stack

## Core Framework
- **React 19.1.1** - Latest React with modern features
- **Create React App** - Build toolchain and development server
- **React DOM 19.1.1** - DOM rendering

## Key Libraries
- **@tanstack/react-query 5.85.0** - Server state management and caching
- **framer-motion 12.23.12** - Animation library for smooth UI transitions
- **parse 6.1.1** - Backend-as-a-Service integration
- **react-icons 5.5.0** - Icon library
- **tailwindcss 3.4.17** - Utility-first CSS framework

## Testing
- **@testing-library/react** - React component testing
- **@testing-library/jest-dom** - Custom Jest matchers
- **@testing-library/user-event** - User interaction simulation
- **Jest** - Test runner (included with CRA)

## Development Tools
- **ESLint** - Code linting with react-app config
- **React Scripts 5.0.1** - Build and development scripts

## Common Commands

### Development
```bash
npm start          # Start development server (localhost:3000)
npm test           # Run tests in watch mode
npm run build      # Create production build
npm run eject      # Eject from CRA (irreversible)
```

### Package Management
```bash
npm install        # Install dependencies
npm install <pkg>  # Add new dependency
npm install -D <pkg> # Add dev dependency
```

## Build Configuration
- Uses Create React App's default webpack configuration
- Supports modern JavaScript features via Babel
- Hot reloading in development
- Optimized production builds with minification