"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RefreshCw,
  AlertCircle,
  CreditCard,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import PaymentForm from "./PaymentForm";
import PaymentErrorHandler from "./PaymentErrorHandler";

export default function PaymentRetry({
  booking,
  previousError,
  onSuccess,
  onCancel,
  maxRetries = 3,
}) {
  const [retryCount, setRetryCount] = useState(0);
  const [currentError, setCurrentError] = useState(previousError);
  const [isRetrying, setIsRetrying] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const handleRetryAttempt = () => {
    if (retryCount >= maxRetries) {
      return;
    }

    setIsRetrying(true);
    setCurrentError(null);
    setShowPaymentForm(true);
    setRetryCount((prev) => prev + 1);
  };

  const handlePaymentSuccess = (paymentIntent) => {
    setIsRetrying(false);
    onSuccess(paymentIntent);
  };

  const handlePaymentError = (error) => {
    setIsRetrying(false);
    setCurrentError(error);
    setShowPaymentForm(false);
  };

  const handleGoBack = () => {
    setShowPaymentForm(false);
    setCurrentError(null);
    onCancel();
  };

  const canRetry = retryCount < maxRetries;
  const remainingRetries = maxRetries - retryCount;

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4"
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        >
          <RefreshCw className="w-8 h-8 text-yellow-600" />
        </motion.div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">Retry Payment</h1>
        <p className="text-gray-600">Let's try processing your payment again</p>
      </div>

      {/* Retry Status */}
      <motion.div
        className="bg-white border border-gray-200 rounded-lg p-6 mb-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Payment Attempts
          </h3>
          <div className="flex items-center space-x-2">
            {[...Array(maxRetries)].map((_, index) => (
              <div
                key={index}
                className={`w-3 h-3 rounded-full ${
                  index < retryCount
                    ? currentError
                      ? "bg-red-400"
                      : "bg-yellow-400"
                    : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Attempts made:</span>
            <span className="font-medium text-gray-900">
              {retryCount} of {maxRetries}
            </span>
          </div>

          {canRetry && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Remaining attempts:</span>
              <span className="font-medium text-green-600">
                {remainingRetries}
              </span>
            </div>
          )}
        </div>

        {!canRetry && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
            <div className="flex items-start">
              <XCircle className="w-5 h-5 text-red-600 mr-2 mt-0.5" />
              <div>
                <p className="text-sm text-red-800 font-medium">
                  Maximum retry attempts reached
                </p>
                <p className="text-sm text-red-700 mt-1">
                  Please contact support or try a different payment method.
                </p>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Booking Summary */}
      <motion.div
        className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Booking Summary
        </h3>
        <div className="space-y-2">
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
          <div className="flex justify-between border-t pt-2">
            <span className="text-lg font-semibold text-gray-900">Total:</span>
            <span className="text-xl font-bold text-blue-600">
              ${booking.totalCost}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Error Display */}
      <AnimatePresence>
        {currentError && !showPaymentForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6"
          >
            <PaymentErrorHandler
              error={currentError}
              onRetry={canRetry ? handleRetryAttempt : null}
              onGoBack={handleGoBack}
              onContactSupport={() => {
                // Handle contact support
                window.open("mailto:support@care.xyz", "_blank");
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payment Form */}
      <AnimatePresence>
        {showPaymentForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex items-center mb-4">
                <Clock className="w-5 h-5 text-blue-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Attempt #{retryCount}
                </h3>
              </div>

              <PaymentForm
                amount={booking.totalCost}
                currency="usd"
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
                loading={isRetrying}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Buttons */}
      {!showPaymentForm && (
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="grid md:grid-cols-2 gap-4">
            {canRetry && (
              <button
                onClick={handleRetryAttempt}
                disabled={isRetrying}
                className={`flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                  isRetrying
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {isRetrying ? (
                  <>
                    <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-2" />
                    Retrying...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-5 h-5 mr-2" />
                    Try Again ({remainingRetries} left)
                  </>
                )}
              </button>
            )}

            <button
              onClick={handleGoBack}
              className="flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all duration-200"
            >
              Cancel & Go Back
            </button>
          </div>

          {!canRetry && (
            <button
              onClick={() => window.open("mailto:support@care.xyz", "_blank")}
              className="w-full flex items-center justify-center px-6 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-all duration-200"
            >
              <AlertCircle className="w-5 h-5 mr-2" />
              Contact Support
            </button>
          )}
        </motion.div>
      )}

      {/* Tips for successful payment */}
      <motion.div
        className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h4 className="text-sm font-semibold text-blue-900 mb-2">
          Tips for successful payment:
        </h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Ensure your card has sufficient funds</li>
          <li>• Check that your card details are correct</li>
          <li>• Make sure your internet connection is stable</li>
          <li>• Contact your bank if the card is being declined</li>
        </ul>
      </motion.div>
    </div>
  );
}
