import React from 'react';
import { motion } from 'framer-motion';
import { 
  FiZap, 
  FiUsers, 
  FiBarChart2, 
  FiShield, 
  FiSmartphone, 
  FiGlobe,
  FiCode,
  FiHeart,
  FiTrendingUp
} from 'react-icons/fi';

const Features = () => {
  const features = [
    {
      icon: FiZap,
      title: 'Lightning Fast',
      description: 'Create polls in seconds with our intuitive interface. No complex setup required.',
      color: 'from-yellow-400 to-orange-500'
    },
    {
      icon: FiUsers,
      title: 'Real-time Collaboration',
      description: 'Watch votes come in live and engage with your audience in real-time.',
      color: 'from-blue-400 to-indigo-500'
    },
    {
      icon: FiBarChart2,
      title: 'Advanced Analytics',
      description: 'Get detailed insights with beautiful charts and comprehensive reporting.',
      color: 'from-green-400 to-emerald-500'
    },
    {
      icon: FiShield,
      title: 'Privacy First',
      description: 'Your data stays secure with enterprise-grade encryption and privacy controls.',
      color: 'from-purple-400 to-violet-500'
    },
    {
      icon: FiSmartphone,
      title: 'Mobile Optimized',
      description: 'Perfect experience across all devices with responsive design.',
      color: 'from-pink-400 to-rose-500'
    },
    {
      icon: FiGlobe,
      title: 'Global Reach',
      description: 'Multi-language support and global CDN for worldwide accessibility.',
      color: 'from-cyan-400 to-teal-500'
    },
    {
      icon: FiCode,
      title: 'Open Source',
      description: 'Fully open source with active community contributions and transparency.',
      color: 'from-slate-400 to-gray-500'
    },
    {
      icon: FiHeart,
      title: 'Self-Hostable',
      description: 'Deploy on your own infrastructure with complete control over your data.',
      color: 'from-red-400 to-pink-500'
    },
    {
      icon: FiTrendingUp,
      title: 'Scalable',
      description: 'From small teams to enterprise - scales with your growing needs.',
      color: 'from-indigo-400 to-purple-500'
    }
  ];

  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
            Everything you need to create
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent block">
              amazing polls
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            VoteFlow combines powerful features with elegant design to make polling effortless and engaging.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 border border-slate-100"
            >
              {/* Icon */}
              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-r ${feature.color} mb-6 group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon className="w-6 h-6 text-white" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold text-slate-900 mb-3 group-hover:text-indigo-600 transition-colors">
                {feature.title}
              </h3>
              <p className="text-slate-600 leading-relaxed">
                {feature.description}
              </p>

              {/* Hover Effect */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-600/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mt-16"
        >
          <div className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-full text-indigo-700 font-medium">
            <span>And much more coming soon</span>
            <motion.div
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              →
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Features;