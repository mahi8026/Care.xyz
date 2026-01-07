"use client";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CreditCard,
  RefreshCw,
  HelpCircle,
  ArrowLeft,
} from "lucide-react";

// Common payment error types and their user-friendly messages
const errorMessages = {
  card_declined: {
    title: "Card Declined",
    message:
      "Your card was declined. Please try a different payment method or contact your bank.",
    icon: CreditCard,
    color: "red",
    canRetry: true,
  },
  insufficient_funds: {
    title: "Insufficient Funds",
    message:
      "Your card has insufficient funds. Please try a different card or add funds to your account.",
    icon: CreditCard,
    color: "red",
    canRetry: true,
  },
  expired_card: {
    title: "Card Expired",
    message:
      "Your card has expired. Please use a different card or update your card information.",
    icon: CreditCard,
    color: "red",
    canRetry: true,
  },
  incorrect_cvc: {
    title: "Incorrect Security Code",
    message:
      "The security code (CVC) you entered is incorrect. Please check and try again.",
    icon: CreditCard,
    color: "red",
    canRetry: true,
  },
  processing_error: {
    title: "Processing Error",
    message:
      "There was an error processing your payment. Please try again in a few moments.",
    icon: AlertCircle,
    color: "red",
    canRetry: true,
  },
  network_error: {
    title: "Connection Error",
    message:
      "Unable to connect to payment services. Please check your internet connection and try again.",
    icon: AlertCircle,
    color: "red",
    canRetry: true,
  },
  authentication_required: {
    title: "Authentication Required",
    message:
      "Your bank requires additional authentication. Please complete the verification process.",
    icon: HelpCircle,
    color: "yellow",
    canRetry: true,
  },
  default: {
    title: "Payment Error",
    message:
      "An unexpected error occurred while processing your payment. Please try again.",
    icon: AlertCircle,
    color: "red",
    canRetry: true,
  },
};

// Function to categorize Stripe errors
function categorizeError(error) {
  if (!error) return "default";

  const errorCode = error.code || error.type;
  const errorMessage = error.message || "";

  // Map Stripe error codes to our categories
  if (errorCode === "card_declined") {
    if (errorMessage.includes("insufficient")) return "insufficient_funds";
    return "card_declined";
  }

  if (errorCode === "expired_card") return "expired_card";
  if (errorCode === "incorrect_cvc") return "incorrect_cvc";
  if (errorCode === "authentication_required") return "authentication_required";
  if (errorMessage.includes("network") || errorMessage.includes("connection")) {
    return "network_error";
  }

  return "processing_error";
}

export default function PaymentErrorHandler({
  error,
  onRetry,
  onGoBack,
  onContactSupport,
  className = "",
}) {
  if (!error) return null;

  const errorType = categorizeError(error);
  const errorInfo = errorMessages[errorType] || errorMessages.default;
  const IconComponent = errorInfo.icon;

  const getColorClasses = (color) => {
    switch (color) {
      case "red":
        return {
          bg: "bg-red-50",
          border: "border-red-200",
          icon: "text-red-600",
          title: "text-red-800",
          message: "text-red-700",
          button: "bg-red-600 hover:bg-red-700 focus:ring-red-200",
        };
      case "yellow":
        return {
          bg: "bg-yellow-50",
          border: "border-yellow-200",
          icon: "text-yellow-600",
          title: "text-yellow-800",
          message: "text-yellow-700",
          button: "bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-200",
        };
      default:
        return {
          bg: "bg-gray-50",
          border: "border-gray-200",
          icon: "text-gray-600",
          title: "text-gray-800",
          message: "text-gray-700",
          button: "bg-gray-600 hover:bg-gray-700 focus:ring-gray-200",
        };
    }
  };

  const colors = getColorClasses(errorInfo.color);

  return (
    <motion.div
      className={`${colors.bg} ${colors.border} border rounded-lg p-6 ${className}`}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      {/* Error icon and title */}
      <div className="flex items-start mb-4">
        <IconComponent className={`w-6 h-6 ${colors.icon} mr-3 mt-0.5`} />
        <div className="flex-1">
          <h3 className={`text-lg font-semibold ${colors.title} mb-2`}>
            {errorInfo.title}
          </h3>
          <p className={`text-sm ${colors.message} mb-4`}>
            {errorInfo.message}
          </p>
        </div>
      </div>

      {/* Error details (for debugging) */}
      {process.env.NODE_ENV === "development" && error.message && (
        <div className="mb-4 p-3 bg-gray-100 rounded border">
          <p className="text-xs text-gray-600 font-mono">
            Debug: {error.message}
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Retry button */}
        {errorInfo.canRetry && onRetry && (
          <motion.button
            onClick={onRetry}
            className={`flex items-center justify-center px-4 py-2 rounded-lg text-white font-medium transition-all duration-200 ${colors.button}`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </motion.button>
        )}

        {/* Go back button */}
        {onGoBack && (
          <motion.button
            onClick={onGoBack}
            className="flex items-center justify-center px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </motion.button>
        )}

        {/* Contact support button */}
        {onContactSupport && (
          <motion.button
            onClick={onContactSupport}
            className="flex items-center justify-center px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <HelpCircle className="w-4 h-4 mr-2" />
            Contact Support
          </motion.button>
        )}
      </div>

      {/* Help text */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-600">
          If you continue to experience issues, please contact our support team
          for assistance. We're here to help!
        </p>
      </div>
    </motion.div>
  );
}
