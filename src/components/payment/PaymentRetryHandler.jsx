"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  CreditCard,
  RefreshCw,
  Shield,
  CheckCircle,
  XCircle,
  ArrowRight,
} from "lucide-react";
import PaymentForm from "./PaymentForm";

export default function PaymentRetryHandler({
  paymentError,
  paymentIntentId,
  amount,
  currency = "usd",
  recoveryOptions,
  onRetrySuccess,
  onRetryError,
  onCancel,
}) {
  const [retryStep, setRetryStep] = useState("options"); // options, retry, processing
  const [loading, setLoading] = useState(false);

  const handleRetryWithNewCard = () => {
    setRetryStep("retry");
  };

  const handleRetrySuccess = async (paymentResult) => {
    setLoading(true);
    try {
      // Process the retry success
      onRetrySuccess(paymentResult);
    } catch (error) {
      onRetryError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRetryError = (error) => {
    setRetryStep("options");
    onRetryError(error);
  };

  const getErrorIcon = () => {
    switch (paymentError?.code) {
      case "card_declined":
        return <XCircle className="w-8 h-8 text-red-500" />;
      case "insufficient_funds":
        return <AlertCircle className="w-8 h-8 text-orange-500" />;
      case "expired_card":
        return <AlertCircle className="w-8 h-8 text-yellow-500" />;
      default:
        return <AlertCircle className="w-8 h-8 text-red-500" />;
    }
  };

  const getErrorTitle = () => {
    switch (paymentError?.code) {
      case "card_declined":
        return "Card Declined";
      case "insufficient_funds":
        return "Insufficient Funds";
      case "expired_card":
        return "Card Expired";
      case "authentication_required":
        return "Authentication Required";
      default:
        return "Payment Failed";
    }
  };

  const getErrorDescription = () => {
    switch (paymentError?.code) {
      case "card_declined":
        return "Your card was declined by your bank. This could be due to security settings or spending limits.";
      case "insufficient_funds":
        return "There are insufficient funds available on your card to complete this payment.";
      case "expired_card":
        return "The card you're trying to use has expired. Please use a different card or update your card information.";
      case "authentication_required":
        return "Your bank requires additional authentication to complete this payment.";
      default:
        return (
          paymentError?.message ||
          "An unexpected error occurred while processing your payment."
        );
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        {retryStep === "options" && (
          <motion.div
            key="options"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Error Display */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <div className="flex items-start">
                {getErrorIcon()}
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-red-900 mb-2">
                    {getErrorTitle()}
                  </h3>
                  <p className="text-red-800 mb-4">{getErrorDescription()}</p>

                  {paymentError?.code && (
                    <div className="text-sm text-red-700 bg-red-100 rounded px-3 py-2">
                      Error Code: {paymentError.code}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recovery Options */}
            {recoveryOptions && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-blue-900 mb-4 flex items-center">
                  <Shield className="w-5 h-5 mr-2" />
                  What you can do:
                </h4>

                <div className="space-y-3">
                  {recoveryOptions.suggestedActions?.map((action, index) => (
                    <div
                      key={index}
                      className="flex items-center text-blue-800"
                    >
                      <CheckCircle className="w-4 h-4 mr-3 text-blue-600" />
                      {action}
                    </div>
                  ))}
                </div>

                {recoveryOptions.canRetry && (
                  <div className="mt-6 space-y-3">
                    <h5 className="font-medium text-blue-900">
                      Try again with:
                    </h5>

                    {recoveryOptions.alternativePaymentMethods?.includes(
                      "different_card"
                    ) && (
                      <motion.button
                        onClick={handleRetryWithNewCard}
                        className="w-full flex items-center justify-between p-4 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="flex items-center">
                          <CreditCard className="w-5 h-5 text-blue-600 mr-3" />
                          <div className="text-left">
                            <div className="font-medium text-blue-900">
                              Different Card
                            </div>
                            <div className="text-sm text-blue-700">
                              Use another credit or debit card
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-blue-600" />
                      </motion.button>
                    )}

                    {recoveryOptions.alternativePaymentMethods?.includes(
                      "bank_transfer"
                    ) && (
                      <motion.button
                        className="w-full flex items-center justify-between p-4 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors duration-200 opacity-50 cursor-not-allowed"
                        disabled
                      >
                        <div className="flex items-center">
                          <RefreshCw className="w-5 h-5 text-gray-400 mr-3" />
                          <div className="text-left">
                            <div className="font-medium text-gray-600">
                              Bank Transfer
                            </div>
                            <div className="text-sm text-gray-500">
                              Coming soon
                            </div>
                          </div>
                        </div>
                      </motion.button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <motion.button
                onClick={onCancel}
                className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Cancel Booking
              </motion.button>

              {recoveryOptions?.canRetry && (
                <motion.button
                  onClick={handleRetryWithNewCard}
                  className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Try Again
                </motion.button>
              )}
            </div>
          </motion.div>
        )}

        {retryStep === "retry" && (
          <motion.div
            key="retry"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Try Payment Again
              </h3>
              <p className="text-gray-600">
                Please enter a different payment method to complete your
                booking.
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-yellow-800 mb-1">
                    Previous Payment Failed
                  </h4>
                  <p className="text-sm text-yellow-700">
                    {getErrorDescription()}
                  </p>
                </div>
              </div>
            </div>

            <PaymentForm
              amount={amount}
              currency={currency}
              onSuccess={handleRetrySuccess}
              onError={handleRetryError}
              loading={loading}
            />

            <button
              onClick={() => setRetryStep("options")}
              className="w-full py-2 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
            >
              Back to Options
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
