"use client";
import { motion } from "framer-motion";
import { Loader2, CreditCard, Shield, CheckCircle } from "lucide-react";

const loadingSteps = [
  {
    id: "validating",
    title: "Validating payment information",
    icon: CreditCard,
  },
  {
    id: "processing",
    title: "Processing payment securely",
    icon: Shield,
  },
  {
    id: "confirming",
    title: "Confirming transaction",
    icon: CheckCircle,
  },
];

export default function PaymentLoadingState({
  currentStep = "validating",
  message = "Processing your payment...",
}) {
  const getCurrentStepIndex = () => {
    return loadingSteps.findIndex((step) => step.id === currentStep);
  };

  const currentStepIndex = getCurrentStepIndex();

  return (
    <div className="flex flex-col items-center justify-center py-12 px-6">
      {/* Main loading spinner */}
      <motion.div
        className="relative mb-8"
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      >
        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full" />
      </motion.div>

      {/* Current step message */}
      <motion.h3
        className="text-lg font-semibold text-gray-900 mb-2 text-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        key={message}
      >
        {message}
      </motion.h3>

      <p className="text-sm text-gray-600 mb-8 text-center">
        Please don't close this window or refresh the page
      </p>

      {/* Progress steps */}
      <div className="w-full max-w-md space-y-4">
        {loadingSteps.map((step, index) => {
          const isActive = index === currentStepIndex;
          const isCompleted = index < currentStepIndex;
          const isPending = index > currentStepIndex;

          return (
            <motion.div
              key={step.id}
              className={`flex items-center p-3 rounded-lg transition-all duration-300 ${
                isActive
                  ? "bg-blue-50 border border-blue-200"
                  : isCompleted
                  ? "bg-green-50 border border-green-200"
                  : "bg-gray-50 border border-gray-200"
              }`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              {/* Step icon */}
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full mr-3 ${
                  isActive
                    ? "bg-blue-100 text-blue-600"
                    : isCompleted
                    ? "bg-green-100 text-green-600"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {isActive ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isCompleted ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <step.icon className="w-4 h-4" />
                )}
              </div>

              {/* Step title */}
              <div
                className={`text-sm font-medium ${
                  isActive
                    ? "text-blue-900"
                    : isCompleted
                    ? "text-green-900"
                    : "text-gray-500"
                }`}
              >
                {step.title}
              </div>

              {/* Status indicator */}
              {isCompleted && (
                <motion.div
                  className="ml-auto"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Security notice */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200 max-w-md">
        <div className="flex items-start">
          <Shield className="w-5 h-5 text-gray-600 mr-3 mt-0.5" />
          <div>
            <h5 className="text-sm font-medium text-gray-900 mb-1">
              Secure Transaction
            </h5>
            <p className="text-xs text-gray-600">
              Your payment is protected by 256-bit SSL encryption and processed
              securely through Stripe.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
