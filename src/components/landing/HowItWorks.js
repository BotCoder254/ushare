import React from 'react';
import { motion } from 'framer-motion';
import { FiEdit3, FiShare2, FiBarChart2, FiArrowRight } from 'react-icons/fi';

const HowItWorks = () => {
  const steps = [
    {
      icon: FiEdit3,
      title: 'Create Your Poll',
      description: 'Use our intuitive editor to craft engaging questions with multiple choice, rating scales, or open-ended responses.',
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=300&fit=crop&crop=center',
      color: 'from-blue-500 to-indigo-600'
    },
    {
      icon: FiShare2,
      title: 'Share & Engage',
      description: 'Share your poll via link, QR code, or embed it directly into your website or social media.',
      image: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=300&fit=crop&crop=center',
      color: 'from-green-500 to-emerald-600'
    },
    {
      icon: FiBarChart2,
      title: 'Analyze Results',
      description: 'Watch real-time results come in and analyze data with beautiful charts and detailed insights.',
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=300&fit=crop&crop=center',
      color: 'from-purple-500 to-violet-600'
    }
  ];

  return (
    <section id="how-it-works" className="py-20 bg-gradient-to-br from-slate-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
            How VoteFlow Works
          </h2>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            Get started in minutes with our simple three-step process
          </p>
        </motion.div>

        {/* Steps */}
        <div className="space-y-20">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2 }}
              className={`grid lg:grid-cols-2 gap-12 items-center ${
                index % 2 === 1 ? 'lg:grid-flow-col-dense' : ''
              }`}
            >
              {/* Content */}
              <div className={index % 2 === 1 ? 'lg:col-start-2' : ''}>
                <div className="flex items-center space-x-4 mb-6">
                  <div className={`flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-r ${step.color} shadow-lg`}>
                    <step.icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-3xl font-bold text-slate-300">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {index < steps.length - 1 && (
                      <FiArrowRight className="w-6 h-6 text-slate-400 hidden lg:block" />
                    )}
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  {step.title}
                </h3>
                <p className="text-lg text-slate-600 leading-relaxed mb-6">
                  {step.description}
                </p>

                {/* Features List */}
                <ul className="space-y-2">
                  {index === 0 && (
                    <>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                        <span>Multiple question types</span>
                      </li>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                        <span>Custom branding options</span>
                      </li>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                        <span>Advanced logic & branching</span>
                      </li>
                    </>
                  )}
                  {index === 1 && (
                    <>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Social media integration</span>
                      </li>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>QR code generation</span>
                      </li>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Email invitations</span>
                      </li>
                    </>
                  )}
                  {index === 2 && (
                    <>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span>Real-time dashboard</span>
                      </li>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span>Export to CSV/PDF</span>
                      </li>
                      <li className="flex items-center space-x-2 text-slate-600">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span>Advanced filtering</span>
                      </li>
                    </>
                  )}
                </ul>
              </div>

              {/* Image */}
              <motion.div
                whileHover={{ scale: 1.05 }}
                className={`relative ${index % 2 === 1 ? 'lg:col-start-1' : ''}`}
              >
                <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                  <img
                    src={step.image}
                    alt={step.title}
                    className="w-full h-80 object-cover"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-r ${step.color} opacity-20`}></div>
                  
                  {/* Overlay Content */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className={`w-20 h-20 rounded-full bg-gradient-to-r ${step.color} flex items-center justify-center shadow-lg`}>
                      <step.icon className="w-10 h-10 text-white" />
                    </div>
                  </div>
                </div>

                {/* Decorative Elements */}
                <div className={`absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-r ${step.color} rounded-full opacity-20 blur-xl`}></div>
                <div className={`absolute -bottom-4 -left-4 w-32 h-32 bg-gradient-to-r ${step.color} rounded-full opacity-10 blur-2xl`}></div>
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mt-20"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center space-x-2 px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold text-lg hover:shadow-xl transition-all"
          >
            <span>Start Creating Polls</span>
            <FiArrowRight className="w-5 h-5" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
};

export default HowItWorks;