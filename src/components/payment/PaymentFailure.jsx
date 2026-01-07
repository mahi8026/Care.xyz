"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  XCircle,
  RefreshCw,
  ArrowLeft,
  CreditCard,
  HelpCircle,
  Phone,
  Mail,
  AlertTriangle,
} from "lucide-react";

export default function PaymentFailure({
  error,
  booking,
  onRetryPayment,
  onContactSupport,
  onGoBack,
}) {
  const router = useRouter();

  // Categorize error types for better user experience
  const getErrorInfo = (error) => {
    const errorMessage = error?.message || "";
    const errorCode = error?.code || "";

    if (errorCode === "card_declined" || errorMessage.includes("declined")) {
      return {
        title: "Card Declined",
        description:
          "Your card was declined by your bank. This could be due to insufficient funds, security restrictions, or other bank policies.",
        suggestions: [
          "Check your account balance",
          "Contact your bank to authorize the transaction",
          "Try a different payment method",
        ],
        canRetry: true,
        severity: "warning",
      };
    }

    if (errorCode === "expired_card" || errorMessage.includes("expired")) {
      return {
        title: "Card Expired",
        description:
          "The card you're trying to use has expired. Please use a different card or update your payment information.",
        suggestions: [
          "Use a different card",
          "Contact your bank for a replacement card",
          "Update your payment method",
        ],
        canRetry: true,
        severity: "warning",
      };
    }

    if (
      errorCode === "insufficient_funds" ||
      errorMessage.includes("insufficient")
    ) {
      return {
        title: "Insufficient Funds",
        description:
          "Your card has insufficient funds to complete this transaction.",
        suggestions: [
          "Add funds to your account",
          "Use a different payment method",
          "Contact your bank",
        ],
        canRetry: true,
        severity: "warning",
      };
    }

    if (
      errorCode === "authentication_required" ||
      errorMessage.includes("authentication")
    ) {
      return {
        title: "Authentication Required",
        description:
          "Your bank requires additional authentication to complete this payment.",
        suggestions: [
          "Complete the authentication process",
          "Check for SMS or app notifications from your bank",
          "Try again after authentication",
        ],
        canRetry: true,
        severity: "info",
      };
    }

    // Default error
    return {
      title: "Payment Failed",
      description:
        "We encountered an issue while processing your payment. This is usually temporary.",
      suggestions: [
        "Try again in a few minutes",
        "Check your internet connection",
        "Use a different payment method",
        "Contact support if the issue persists",
      ],
      canRetry: true,
      severity: "error",
    };
  };

  const errorInfo = getErrorInfo(error);

  const getSeverityStyles = (severity) => {
    switch (severity) {
      case "warning":
        return {
          bg: "bg-yellow-50",
          border: "border-yellow-200",
          icon: "text-yellow-600",
          title: "text-yellow-800",
          text: "text-yellow-700",
        };
      case "info":
        return {
          bg: "bg-blue-50",
          border: "border-blue-200",
          icon: "text-blue-600",
          title: "text-blue-800",
          text: "text-blue-700",
        };
      default:
        return {
          bg: "bg-red-50",
          border: "border-red-200",
          icon: "text-red-600",
          title: "text-red-800",
          text: "text-red-700",
        };
    }
  };

  const styles = getSeverityStyles(errorInfo.severity);

  const failureVariants = {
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
      {/* Failure Animation */}
      <motion.div
        className="text-center mb-8"
        variants={failureVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div
          className={`inline-flex items-center justify-center w-20 h-20 ${styles.bg} rounded-full mb-4`}
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        >
          <XCircle className={`w-10 h-10 ${styles.icon}`} />
        </motion.div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {errorInfo.title}
        </h1>
        <p className="text-lg text-gray-600">{errorInfo.description}</p>
      </motion.div>

      {/* Error Details */}
      <motion.div
        className={`${styles.bg} ${styles.border} border rounded-lg p-6 mb-6`}
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-start">
          <AlertTriangle className={`w-6 h-6 ${styles.icon} mr-3 mt-0.5`} />
          <div className="flex-1">
            <h3 className={`text-lg font-semibold ${styles.title} mb-2`}>
              What you can do:
            </h3>
            <ul className={`space-y-2 ${styles.text}`}>
              {errorInfo.suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start">
                  <span className="w-1.5 h-1.5 bg-current rounded-full mr-2 mt-2 flex-shrink-0" />
                  {suggestion}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.div>

      {/* Booking Summary */}
      <motion.div
        className="bg-white border border-gray-200 rounded-lg p-6 mb-6"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.3 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Your Booking Details
        </h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">Service:</span>
            <span className="font-medium text-gray-900">
              {booking.serviceName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Duration:</span>
            <span className="font-medium text-gray-900">
              {booking.duration} hours
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Location:</span>
            <span className="font-medium text-gray-900">
              {booking.location.area}, {booking.location.city}
            </span>
          </div>
          <div className="flex justify-between border-t pt-3">
            <span className="text-lg font-semibold text-gray-900">
              Total Amount:
            </span>
            <span className="text-xl font-bold text-blue-600">
              ${booking.totalCost}
            </span>
          </div>
        </div>
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm text-yellow-800">
            <strong>Don't worry!</strong> Your booking details are saved. You
            can retry payment or contact support for assistance.
          </p>
        </div>
      </motion.div>

      {/* Contact Support */}
      <motion.div
        className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-6"
        variants={itemVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.4 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
        <p className="text-gray-600 mb-4">
          Our support team is here to help you complete your booking.
        </p>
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
        {/* Primary actions */}
        <div className="grid md:grid-cols-2 gap-4">
          {errorInfo.canRetry && (
            <motion.button
              onClick={onRetryPayment}
              className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all duration-200"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <RefreshCw className="w-5 h-5 mr-2" />
              Try Payment Again
            </motion.button>
          )}

          <motion.button
            onClick={onContactSupport}
            className="flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <HelpCircle className="w-5 h-5 mr-2" />
            Contact Support
          </motion.button>
        </div>

        {/* Secondary actions */}
        <div className="grid md:grid-cols-2 gap-4">
          <motion.button
            onClick={onGoBack}
            className="flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Edit Booking Details
          </motion.button>

          <motion.button
            onClick={() => router.push("/")}
            className="flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Back to Home
          </motion.button>
        </div>
      </motion.div>

      {/* Debug information (development only) */}
      {process.env.NODE_ENV === "development" && error && (
        <motion.div
          className="mt-8 p-4 bg-gray-100 border border-gray-300 rounded-lg"
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.6 }}
        >
          <h4 className="text-sm font-semibold text-gray-900 mb-2">
            Debug Information:
          </h4>
          <pre className="text-xs text-gray-600 font-mono overflow-x-auto">
            {JSON.stringify(error, null, 2)}
          </pre>
        </motion.div>
      )}
    </div>
  );
}
