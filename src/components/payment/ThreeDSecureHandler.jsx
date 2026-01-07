"use client";
import { useState, useEffect } from "react";
import { useStripe } from "@stripe/react-stripe-js";
import { motion } from "framer-motion";
import {
  Shield,
  Loader2,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Lock,
} from "lucide-react";

export default function ThreeDSecureHandler({
  clientSecret,
  onAuthenticationComplete,
  onAuthenticationError,
}) {
  const stripe = useStripe();
  const [authStatus, setAuthStatus] = useState("pending"); // pending, authenticating, completed, failed
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!stripe || !clientSecret) return;

    handleAuthentication();
  }, [stripe, clientSecret]);

  const handleAuthentication = async () => {
    setAuthStatus("authenticating");
    setError(null);

    try {
      // Handle the 3D Secure authentication
      const { error, paymentIntent } = await stripe.handleCardAction(
        clientSecret
      );

      if (error) {
        setAuthStatus("failed");
        setError(error);
        onAuthenticationError(error);
        return;
      }

      if (paymentIntent.status === "succeeded") {
        setAuthStatus("completed");
        onAuthenticationComplete(paymentIntent);
      } else if (paymentIntent.status === "requires_confirmation") {
        // Confirm the payment after successful authentication
        const { error: confirmError, paymentIntent: confirmedPayment } =
          await stripe.confirmCardPayment(clientSecret);

        if (confirmError) {
          setAuthStatus("failed");
          setError(confirmError);
          onAuthenticationError(confirmError);
        } else {
          setAuthStatus("completed");
          onAuthenticationComplete(confirmedPayment);
        }
      } else {
        setAuthStatus("failed");
        const authError = new Error(
          `Unexpected payment status: ${paymentIntent.status}`
        );
        setError(authError);
        onAuthenticationError(authError);
      }
    } catch (err) {
      console.error("3D Secure authentication error:", err);
      setAuthStatus("failed");
      setError(err);
      onAuthenticationError(err);
    }
  };

  const retryAuthentication = () => {
    handleAuthentication();
  };

  return (
    <div className="max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-lg p-6"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Secure Authentication
          </h3>
          <p className="text-gray-600">
            Your bank requires additional verification to complete this payment
          </p>
        </div>

        {/* Status Display */}
        <div className="space-y-4">
          {authStatus === "pending" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-gray-700">Preparing authentication...</p>
            </motion.div>
          )}

          {authStatus === "authenticating" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <div className="relative">
                <CreditCard className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                <motion.div
                  className="absolute -top-1 -right-1 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <Lock className="w-3 h-3 text-white" />
                </motion.div>
              </div>
              <p className="text-gray-700 font-medium mb-2">
                Authenticating with your bank...
              </p>
              <p className="text-sm text-gray-500">
                You may be redirected to your bank's website or app
              </p>
            </motion.div>
          )}

          {authStatus === "completed" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <p className="text-green-700 font-medium mb-2">
                Authentication Successful!
              </p>
              <p className="text-sm text-gray-600">
                Your payment is being processed...
              </p>
            </motion.div>
          )}

          {authStatus === "failed" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
              <p className="text-red-700 font-medium mb-2">
                Authentication Failed
              </p>
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <p className="text-sm text-red-800">{error.message}</p>
                </div>
              )}
              <button
                onClick={retryAuthentication}
                className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
              >
                Try Again
              </button>
            </motion.div>
          )}
        </div>

        {/* Security Notice */}
        <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-start">
            <Shield className="w-5 h-5 text-gray-600 mr-3 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-1">
                Why is this required?
              </h4>
              <p className="text-sm text-gray-600">
                3D Secure authentication is an additional security layer that
                helps protect you from unauthorized transactions. It's required
                by your bank for online payments.
              </p>
            </div>
          </div>
        </div>

        {/* Progress Indicator */}
        {(authStatus === "pending" || authStatus === "authenticating") && (
          <div className="mt-6">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Authenticating</span>
              <span>Please wait...</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <motion.div
                className="bg-blue-600 h-2 rounded-full"
                initial={{ width: "0%" }}
                animate={{
                  width: authStatus === "authenticating" ? "75%" : "25%",
                }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
