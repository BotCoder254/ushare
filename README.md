# VoteFlow 🗳️

A modern, open-source polling platform built with React and Parse Server. Create beautiful polls, gather insights, and engage your audience with real-time voting.

![VoteFlow Screenshot](https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop&crop=center)

## ✨ Features

- **🚀 Lightning Fast** - Create polls in seconds with our intuitive interface
- **📊 Real-time Analytics** - Watch votes come in live with beautiful charts
- **🔒 Privacy First** - Enterprise-grade security and privacy controls
- **📱 Mobile Optimized** - Perfect experience across all devices
- **🌍 Self-Hostable** - Deploy on your own infrastructure
- **🎨 Modern UI/UX** - Beautiful, accessible design with smooth animations
- **🔐 Secure Authentication** - Email/password, OAuth (Google, GitHub)
- **📈 Advanced Analytics** - Detailed insights and reporting
- **🌐 Open Source** - Fully transparent and community-driven

## 🛠️ Tech Stack

- **Frontend**: React 19, Tailwind CSS, Framer Motion
- **Backend**: Parse Server (Node.js)
- **Database**: MongoDB
- **State Management**: TanStack Query
- **Authentication**: Parse Auth + OAuth
- **Icons**: React Icons
- **Deployment**: Vercel, Netlify, or self-hosted

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or cloud)
- Parse Server (or use Parse Cloud)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/voteflow.git
   cd voteflow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your Parse Server configuration:
   ```env
   REACT_APP_PARSE_APP_ID=your-app-id
   REACT_APP_PARSE_JS_KEY=your-js-key
   REACT_APP_PARSE_SERVER_URL=http://localhost:1337/parse
   ```

4. **Install Tailwind CSS dependencies**
   ```bash
   npm install -D @tailwindcss/forms
   ```

5. **Start the development server**
   ```bash
   npm start
   ```

6. **Open your browser**
   Navigate to `http://localhost:3000`

## 🏗️ Project Structure

```
voteflow/
├── public/                 # Static assets
├── src/
│   ├── components/
│   │   ├── auth/          # Authentication components
│   │   ├── landing/       # Landing page components
│   │   ├── layout/        # Layout components
│   │   └── polls/         # Poll-related components
│   ├── pages/             # Page components
│   ├── utils/             # Utility functions
│   ├── App.js             # Main app component
│   ├── index.js           # Entry point
│   └── index.css          # Global styles
├── tailwind.config.js     # Tailwind configuration
└── package.json           # Dependencies and scripts
```

## 🔧 Configuration

### Parse Server Setup

1. **Install Parse Server**
   ```bash
   npm install -g parse-server mongodb-runner
   ```

2. **Start MongoDB**
   ```bash
   mongodb-runner start
   ```

3. **Start Parse Server**
   ```bash
   parse-server --appId your-app-id --masterKey your-master-key --databaseURI mongodb://localhost/voteflow
   ```

### OAuth Configuration (Optional)

For social logins, configure OAuth providers in your Parse Server:

```javascript
// In your Parse Server configuration
{
  oauth: {
    google: {
      client_id: "your-google-client-id",
      client_secret: "your-google-client-secret"
    },
    github: {
      client_id: "your-github-client-id",
      client_secret: "your-github-client-secret"
    }
  }
}
```

## 🎨 Customization

### Colors

The app uses a modern color palette with Indigo and Purple gradients. You can customize colors in `tailwind.config.js`:

```javascript
colors: {
  primary: {
    // Your primary color shades
  },
  secondary: {
    // Your secondary color shades
  }
}
```

### Fonts

The app uses Inter font by default. You can change it in `src/index.css`:

```css
@import url('https://fonts.googleapis.com/css2?family=YourFont:wght@300;400;500;600;700&display=swap');
```

## 📱 Mobile Responsiveness

VoteFlow is built mobile-first with:
- Responsive grid layouts
- Touch-friendly interactions
- Optimized forms for mobile keyboards
- Progressive Web App (PWA) ready

## 🔒 Security Features

- **Secure Authentication**: Parse Auth with session management
- **CSRF Protection**: Built-in CSRF protection for forms
- **Input Validation**: Client and server-side validation
- **Rate Limiting**: API rate limiting to prevent abuse
- **Data Encryption**: All data encrypted in transit and at rest

## 🚀 Deployment

### Vercel (Recommended)

1. **Connect your repository to Vercel**
2. **Set environment variables in Vercel dashboard**
3. **Deploy automatically on push**

### Netlify

1. **Connect your repository to Netlify**
2. **Set build command**: `npm run build`
3. **Set publish directory**: `build`
4. **Set environment variables**

### Self-Hosting

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Serve the build folder**
   ```bash
   npx serve -s build
   ```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [React](https://reactjs.org/) - The web framework used
- [Parse Server](https://parseplatform.org/) - Backend as a Service
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Framer Motion](https://www.framer.com/motion/) - Animation library
- [React Icons](https://react-icons.github.io/react-icons/) - Icon library

## 📞 Support

- 📧 Email: support@voteflow.com
- 💬 Discord: [Join our community](https://discord.gg/voteflow)
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/voteflow/issues)
- 📖 Documentation: [docs.voteflow.com](https://docs.voteflow.com)

---

Made with ❤️ by the VoteFlow community