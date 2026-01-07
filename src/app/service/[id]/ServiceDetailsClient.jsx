"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  CheckCircle,
  Star,
  Clock,
  Shield,
  Award,
  ArrowRight,
  Heart,
  Users,
  Calendar,
} from "lucide-react";

export default function ServiceDetailsClient({
  service,
  serviceReviews,
  averageRating,
}) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut",
      },
    },
  };

  return (
    <div className="min-h-screen pt-20">
      {/* Hero Section */}
      <section className="gradient-hero py-20">
        <motion.div
          className="container-custom"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div variants={itemVariants}>
              <div className="inline-flex items-center px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full border border-white/30 mb-6">
                <Shield className="w-4 h-4 text-blue-600 mr-2" />
                <span className="text-sm font-medium text-gray-700">
                  Verified Professional Service
                </span>
              </div>

              <h1 className="text-h1 text-gray-900 mb-6">{service.title}</h1>
              <p className="text-body-large text-gray-600 mb-8">
                {service.description}
              </p>

              <div className="flex flex-wrap gap-4 mb-8">
                <div className="flex items-center bg-white/50 backdrop-blur-sm rounded-lg px-4 py-2">
                  <Clock className="w-5 h-5 text-blue-600 mr-2" />
                  <span className="text-sm font-medium">
                    {service.minDuration}-{service.maxDuration} hours
                  </span>
                </div>
                <div className="flex items-center bg-white/50 backdrop-blur-sm rounded-lg px-4 py-2">
                  <Star className="w-5 h-5 text-yellow-500 mr-2" />
                  <span className="text-sm font-medium">
                    {averageRating.toFixed(1)} rating
                  </span>
                </div>
                <div className="flex items-center bg-white/50 backdrop-blur-sm rounded-lg px-4 py-2">
                  <Users className="w-5 h-5 text-green-600 mr-2" />
                  <span className="text-sm font-medium">
                    {serviceReviews.length}+ reviews
                  </span>
                </div>
              </div>

              <Link
                href={`/booking/${service.id}`}
                className="btn-primary text-lg px-8 py-4 inline-flex items-center"
              >
                Book Service Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </motion.div>

            <motion.div variants={itemVariants} className="relative">
              <div className="card p-8 bg-white/80 backdrop-blur-sm">
                <div className="text-center mb-6">
                  <div className="text-h2 text-blue-600 font-bold">
                    ৳{service.hourlyRate}
                  </div>
                  <div className="text-body text-gray-600">per hour</div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="font-medium text-gray-700">
                      Minimum Duration
                    </span>
                    <span className="text-gray-900">
                      {service.minDuration} hours
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="font-medium text-gray-700">
                      Maximum Duration
                    </span>
                    <span className="text-gray-900">
                      {service.maxDuration} hours
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="font-medium text-gray-700">
                      Availability
                    </span>
                    <span className="text-green-600 font-medium flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      24/7 Available
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span className="font-medium text-gray-700">
                      Response Time
                    </span>
                    <span className="text-gray-900">Within 2 hours</span>
                  </div>
                </div>

                <Link
                  href={`/booking/${service.id}`}
                  className="btn-primary w-full flex items-center justify-center text-lg"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  Schedule Service
                </Link>

                <p className="text-body-small text-gray-500 text-center mt-4">
                  Secure booking • Verified caregivers • 24/7 support
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-h2 text-gray-900 mb-6">What's Included</h2>
            <p className="text-body-large text-gray-600">
              Comprehensive care services with professional standards
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {service.features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="card p-6 group"
              >
                <div className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mr-4 mt-1 flex-shrink-0 group-hover:scale-110 transition-transform" />
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">
                      {feature}
                    </h3>
                    <p className="text-body-small text-gray-600">
                      Professional service with attention to detail and safety
                      standards.
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      {serviceReviews.length > 0 && (
        <section className="py-20 bg-gray-50">
          <div className="container-custom">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-16"
            >
              <h2 className="text-h2 text-gray-900 mb-6">What Families Say</h2>
              <div className="flex items-center justify-center mb-4">
                <div className="flex items-center mr-4">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-6 h-6 ${
                        i < Math.floor(averageRating)
                          ? "text-yellow-400 fill-current"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-h4 font-bold text-gray-900">
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-body text-gray-600 ml-2">
                  ({serviceReviews.length} reviews)
                </span>
              </div>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {serviceReviews.slice(0, 6).map((review, index) => (
                <motion.div
                  key={review.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="card p-6"
                >
                  <div className="flex items-center mb-4">
                    <img
                      src={review.userPhoto}
                      alt={review.userName}
                      className="w-12 h-12 rounded-full object-cover mr-4"
                    />
                    <div>
                      <h4 className="font-semibold text-gray-900">
                        {review.userName}
                      </h4>
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.floor(review.rating)
                                ? "text-yellow-400 fill-current"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-body-small text-gray-600">
                          {review.rating}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-body text-gray-600 mb-4 italic">
                    "{review.review}"
                  </p>
                  <div className="flex items-center text-body-small text-blue-600">
                    <Award className="w-4 h-4 mr-2" />
                    Verified Customer
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust Indicators */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-h2 text-gray-900 mb-6">
              Why Trust Our Caregivers
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                icon: Shield,
                title: "Background Verified",
                description:
                  "All caregivers undergo comprehensive background checks",
              },
              {
                icon: Award,
                title: "Certified Professionals",
                description:
                  "Licensed and certified with ongoing training programs",
              },
              {
                icon: Heart,
                title: "Compassionate Care",
                description:
                  "Selected for their empathy and dedication to care",
              },
              {
                icon: Users,
                title: "Experienced Team",
                description:
                  "Average 5+ years of professional caregiving experience",
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-2xl mb-4">
                  <item.icon className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-h4 text-gray-900 mb-3">{item.title}</h3>
                <p className="text-body text-gray-600">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-primary text-white">
        <div className="container-custom text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-h2 mb-6">Ready to Book {service.title}?</h2>
            <p className="text-body-large mb-8 opacity-90 max-w-2xl mx-auto">
              Professional caregivers available 24/7 for your family's needs.
              Secure booking with instant confirmation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href={`/booking/${service.id}`}
                className="bg-white text-blue-600 hover:bg-gray-100 font-semibold py-4 px-8 rounded-lg text-lg transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl inline-flex items-center justify-center"
              >
                <Calendar className="w-5 h-5 mr-2" />
                Book Service Now
              </Link>
              <Link
                href="/"
                className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-blue-600 font-semibold py-4 px-8 rounded-lg text-lg transition-all duration-200 transform hover:scale-105"
              >
                View All Services
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
