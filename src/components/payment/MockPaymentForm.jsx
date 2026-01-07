"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  CreditCard,
  Lock,
  CheckCircle,
  AlertTriangle,
  Play,
} from "lucide-react";

export default function MockPaymentForm({
  amount,
  currency = "usd",
  onSuccess,
  onError,
  loading = false,
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [testScenario, setTestScenario] = useState("success");

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount);
  };

  const handleMockPayment = async () => {
    setIsProcessing(true);

    // Simulate payment processing delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    if (testScenario === "success") {
      // Mock successful payment intent
      const mockPaymentIntent = {
        id: `pi_mock_${Date.now()}`,
        status: "succeeded",
        amount: Math.round(amount * 100),
        currency,
        created: Math.floor(Date.now() / 1000),
        payment_method: {
          id: `pm_mock_${Date.now()}`,
          card: {
            brand: "visa",
            last4: "4242",
            exp_month: 12,
            exp_year: 2025,
          },
        },
      };
      onSuccess(mockPaymentIntent);
    } else {
      // Mock payment error
      const mockError = {
        type: "card_error",
        code: testScenario,
        message: getErrorMessage(testScenario),
      };
      onError(mockError);
    }

    setIsProcessing(false);
  };

  const getErrorMessage = (scenario) => {
    switch (scenario) {
      case "card_declined":
        return "Your card was declined.";
      case "insufficient_funds":
        return "Your card has insufficient funds.";
      case "expired_card":
        return "Your card has expired.";
      case "incorrect_cvc":
        return "Your card's security code is incorrect.";
      default:
        return "An error occurred while processing your payment.";
    }
  };

  const testScenarios = [
    { value: "success", label: "Successful Payment", color: "green" },
    { value: "card_declined", label: "Card Declined", color: "red" },
    { value: "insufficient_funds", label: "Insufficient Funds", color: "red" },
    { value: "expired_card", label: "Expired Card", color: "red" },
    { value: "incorrect_cvc", label: "Incorrect CVC", color: "red" },
  ];

  return (
    <div className="max-w-md mx-auto">
      <motion.div
        className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-start">
          <AlertTriangle className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-yellow-800 mb-1">
              Demo Mode
            </h4>
            <p className="text-sm text-yellow-700">
              Stripe is not configured. This is a mock payment form for testing
              the booking flow.
            </p>
          </div>
        </div>
      </motion.div>

      <div className="space-y-6">
        {/* Test Scenario Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Test Scenario
          </label>
          <div className="space-y-2">
            {testScenarios.map((scenario) => (
              <motion.div
                key={scenario.value}
                className={`relative border rounded-lg p-3 cursor-pointer transition-all duration-200 ${
                  testScenario === scenario.value
                    ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setTestScenario(scenario.value)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center">
                  <div
                    className={`w-4 h-4 rounded-full border-2 mr-3 ${
                      testScenario === scenario.value
                        ? "border-blue-500 bg-blue-500"
                        : "border-gray-300"
                    }`}
                  >
                    {testScenario === scenario.value && (
                      <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">
                      {scenario.label}
                    </div>
                    {scenario.value !== "success" && (
                      <div className="text-sm text-gray-500">
                        {getErrorMessage(scenario.value)}
                      </div>
                    )}
                  </div>
                  <div
                    className={`w-3 h-3 rounded-full ${
                      scenario.color === "green" ? "bg-green-500" : "bg-red-500"
                    }`}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Mock Card Display */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Mock Card Information
          </label>
          <div className="border rounded-lg p-4 bg-gray-50">
            <div className="flex items-center mb-2">
              <CreditCard className="w-5 h-5 text-gray-600 mr-2" />
              <span className="font-medium text-gray-900">Test Card</span>
            </div>
            <div className="text-sm text-gray-600 space-y-1">
              <div>Card Number: •••• •••• •••• 4242</div>
              <div>Expiry: 12/25 | CVC: 123</div>
              <div>Name: Test User</div>
            </div>
          </div>
        </div>

        {/* Payment Amount */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-900">
              Total Amount:
            </span>
            <span className="text-xl font-bold text-blue-600">
              {formatCurrency(amount)}
            </span>
          </div>
        </div>

        {/* Security Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <Lock className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
            <div>
              <h5 className="text-sm font-medium text-blue-900 mb-1">
                Demo Mode Notice
              </h5>
              <p className="text-sm text-blue-800">
                This is a simulated payment for testing purposes. No actual
                payment will be processed.
              </p>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <motion.button
          type="button"
          onClick={handleMockPayment}
          disabled={isProcessing || loading}
          className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
            isProcessing || loading
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-blue-600 text-white hover:bg-blue-700 focus:ring-4 focus:ring-blue-200"
          }`}
          whileHover={isProcessing || loading ? {} : { scale: 1.02 }}
          whileTap={isProcessing || loading ? {} : { scale: 0.98 }}
        >
          {isProcessing || loading ? (
            <div className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-2" />
              Processing Mock Payment...
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <Play className="w-5 h-5 mr-2" />
              Simulate Payment ({formatCurrency(amount)})
            </div>
          )}
        </motion.button>

        {/* Instructions */}
        <div className="text-center">
          <p className="text-xs text-gray-500">
            Configure Stripe API keys to enable real payment processing
          </p>
        </div>
      </div>
    </div>
  );
}
