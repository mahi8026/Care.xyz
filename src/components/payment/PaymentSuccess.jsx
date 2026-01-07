"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  Download,
  Mail,
  ArrowRight,
  Home,
  Phone,
} from "lucide-react";

export default function PaymentSuccess({
  booking,
  paymentIntent,
  onDownloadReceipt,
  onViewBookings,
}) {
  const router = useRouter();

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount / 100); // Stripe amounts are in cents
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  const successVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut",
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: "easeOut",
      },
    },
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      {/* Success Animation */}
      <motion.div
        className="text-center mb-8"
        variants={successVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div
          className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4"
          animate={{
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        >
          <CheckCircle className="w-10 h-10 text-green-600" />
        </motion.div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Payment Successful!
        </h1>
        <p className="text-lg text-gray-600">
          Your booking has been confirmed and payment processed successfully.
        </p>
      </motion.div>

      {/* Booking Confirmation Card */}
      <motion.div
        className="bg-white border border-gray-200 rounded-lg p-6 mb-6"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Booking Confirmed
          </h2>
          <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
            Confirmed
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-start">
              <Calendar className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Booking ID</div>
                <div className="font-medium text-gray-900">
                  #{booking.id || "BOOK-" + Date.now()}
                </div>
              </div>
            </div>

            <div className="flex items-start">
              <Clock className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Service</div>
                <div className="font-medium text-gray-900">
                  {booking.serviceName}
                </div>
                <div className="text-sm text-gray-500">
                  {booking.duration} hours
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-start">
              <MapPin className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Location</div>
                <div className="font-medium text-gray-900">
                  {booking.location.area}, {booking.location.city}
                </div>
                <div className="text-sm text-gray-500">
                  {booking.location.division}
                </div>
              </div>
            </div>

            <div className="flex items-start">
              <CreditCard className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Amount Paid</div>
                <div className="font-medium text-gray-900">
                  {formatCurrency(paymentIntent.amount)}
                </div>
                <div className="text-sm text-gray-500">
                  Payment ID: {paymentIntent.id}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* What's Next Section */}
      <motion.div
        className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.3 }}
      >
        <h3 className="text-lg font-semibold text-blue-900 mb-4">
          What happens next?
        </h3>
        <div className="space-y-3">
          <div className="flex items-start">
            <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">
              1
            </div>
            <div>
              <div className="font-medium text-blue-900">
                Caregiver Assignment
              </div>
              <div className="text-sm text-blue-800">
                We'll match you with a qualified caregiver within 2 hours
              </div>
            </div>
          </div>

          <div className="flex items-start">
            <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">
              2
            </div>
            <div>
              <div className="font-medium text-blue-900">
                Confirmation Details
              </div>
              <div className="text-sm text-blue-800">
                You'll receive caregiver details and contact information via
                email and SMS
              </div>
            </div>
          </div>

          <div className="flex items-start">
            <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">
              3
            </div>
            <div>
              <div className="font-medium text-blue-900">Service Delivery</div>
              <div className="text-sm text-blue-800">
                Your caregiver will arrive at the scheduled time and provide
                excellent care
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Contact Information */}
      <motion.div
        className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-6"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.4 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex items-center">
            <Phone className="w-5 h-5 text-gray-600 mr-3" />
            <div>
              <div className="font-medium text-gray-900">Call Us</div>
              <div className="text-sm text-gray-600">+1 (555) 123-4567</div>
            </div>
          </div>
          <div className="flex items-center">
            <Mail className="w-5 h-5 text-gray-600 mr-3" />
            <div>
              <div className="font-medium text-gray-900">Email Support</div>
              <div className="text-sm text-gray-600">support@care.xyz</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        className="space-y-4"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.5 }}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <button
            onClick={onDownloadReceipt}
            className="flex items-center justify-center px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-all duration-200"
          >
            <Download className="w-5 h-5 mr-2" />
            Download Receipt
          </button>

          <button
            onClick={onViewBookings}
            className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all duration-200"
          >
            <Calendar className="w-5 h-5 mr-2" />
            View My Bookings
          </button>
        </div>

        <button
          onClick={() => router.push("/")}
          className="w-full flex items-center justify-center px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-all duration-200"
        >
          <Home className="w-5 h-5 mr-2" />
          Back to Home
          <ArrowRight className="w-5 h-5 ml-2" />
        </button>
      </motion.div>

      {/* Email Confirmation Notice */}
      <motion.div
        className="text-center mt-8"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.6 }}
      >
        <div className="flex items-center justify-center mb-2">
          <Mail className="w-5 h-5 text-gray-400 mr-2" />
          <span className="text-sm text-gray-600">
            Confirmation email sent to {booking.userEmail}
          </span>
        </div>
        <p className="text-xs text-gray-500">
          Please check your email for detailed booking information and receipt
        </p>
      </motion.div>
    </div>
  );
}
