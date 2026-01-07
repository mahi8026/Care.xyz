"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react";

export default function StripeTestStatus() {
  const [status, setStatus] = useState("checking"); // checking, configured, not-configured, error
  const [details, setDetails] = useState({});

  useEffect(() => {
    checkStripeConfiguration();
  }, []);

  const checkStripeConfiguration = () => {
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

    const checks = {
      hasPublishableKey: !!publishableKey,
      isValidPublishableKey: publishableKey && publishableKey.startsWith("pk_"),
      isTestKey: publishableKey && publishableKey.startsWith("pk_test_"),
      isNotPlaceholder:
        publishableKey && !publishableKey.includes("your_publishable_key_here"),
    };

    const allPassed = Object.values(checks).every(Boolean);

    setDetails(checks);
    setStatus(allPassed ? "configured" : "not-configured");
  };

  const getStatusIcon = () => {
    switch (status) {
      case "checking":
        return <Loader2 className="w-5 h-5 animate-spin text-blue-600" />;
      case "configured":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "not-configured":
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getStatusMessage = () => {
    switch (status) {
      case "checking":
        return "Checking Stripe configuration...";
      case "configured":
        return "Stripe is properly configured! ✨";
      case "not-configured":
        return "Stripe configuration needs attention";
      default:
        return "Configuration status unknown";
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "configured":
        return "bg-green-50 border-green-200";
      case "not-configured":
        return "bg-red-50 border-red-200";
      default:
        return "bg-yellow-50 border-yellow-200";
    }
  };

  return (
    <motion.div
      className={`p-4 rounded-lg border ${getStatusColor()}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center mb-3">
        {getStatusIcon()}
        <h4 className="ml-2 font-medium text-gray-900">{getStatusMessage()}</h4>
      </div>

      {status !== "checking" && (
        <div className="space-y-2 text-sm">
          <div className="flex items-center">
            {details.hasPublishableKey ? (
              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
            ) : (
              <XCircle className="w-4 h-4 text-red-500 mr-2" />
            )}
            <span>Publishable key present</span>
          </div>

          <div className="flex items-center">
            {details.isValidPublishableKey ? (
              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
            ) : (
              <XCircle className="w-4 h-4 text-red-500 mr-2" />
            )}
            <span>Valid Stripe key format</span>
          </div>

          <div className="flex items-center">
            {details.isTestKey ? (
              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
            ) : (
              <AlertCircle className="w-4 h-4 text-yellow-500 mr-2" />
            )}
            <span>Using test key (recommended for development)</span>
          </div>

          <div className="flex items-center">
            {details.isNotPlaceholder ? (
              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
            ) : (
              <XCircle className="w-4 h-4 text-red-500 mr-2" />
            )}
            <span>Not using placeholder key</span>
          </div>
        </div>
      )}

      {status === "configured" && (
        <div className="mt-3 p-2 bg-green-100 rounded text-sm text-green-800">
          🎉 Ready to process payments! You can now test the full booking flow.
        </div>
      )}
    </motion.div>
  );
}
