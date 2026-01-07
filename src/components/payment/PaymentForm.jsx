"use client";
import { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  Lock,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import StripeConfigNotice from "./StripeConfigNotice";
import MockPaymentForm from "./MockPaymentForm";

// Load Stripe outside of component to avoid recreating on every render
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
);

// Check if Stripe is properly configured
const isStripeConfigured = () => {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  return (
    publishableKey &&
    !publishableKey.includes("your_publishable_key_here") &&
    publishableKey.startsWith("pk_")
  );
};

// Card element styling
const cardElementOptions = {
  style: {
    base: {
      fontSize: "16px",
      color: "#374151",
      fontFamily: '"Inter", sans-serif',
      "::placeholder": {
        color: "#9CA3AF",
      },
      iconColor: "#6B7280",
    },
    invalid: {
      color: "#EF4444",
      iconColor: "#EF4444",
    },
    complete: {
      color: "#059669",
      iconColor: "#059669",
    },
  },
  hidePostalCode: false,
};

// Payment method selection component
function PaymentMethodSelector({ selectedMethod, onMethodChange }) {
  const methods = [
    {
      id: "card",
      name: "Credit/Debit Card",
      icon: CreditCard,
      description: "Visa, Mastercard, American Express",
    },
  ];

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-gray-700 mb-3">
        Select Payment Method
      </h4>
      {methods.map((method) => (
        <motion.div
          key={method.id}
          className={`relative border rounded-lg p-4 cursor-pointer transition-all duration-200 ${
            selectedMethod === method.id
              ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200"
              : "border-gray-200 hover:border-gray-300"
          }`}
          onClick={() => onMethodChange(method.id)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="flex items-center">
            <div
              className={`w-4 h-4 rounded-full border-2 mr-3 ${
                selectedMethod === method.id
                  ? "border-blue-500 bg-blue-500"
                  : "border-gray-300"
              }`}
            >
              {selectedMethod === method.id && (
                <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
              )}
            </div>
            <method.icon className="w-5 h-5 text-gray-600 mr-3" />
            <div>
              <div className="font-medium text-gray-900">{method.name}</div>
              <div className="text-sm text-gray-500">{method.description}</div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// Main payment form component
function PaymentFormContent({
  amount,
  currency = "usd",
  bookingData = null,
  onSuccess,
  onError,
  loading: externalLoading = false,
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardError, setCardError] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState("card");
  const [processingStep, setProcessingStep] = useState("");

  const isLoading = loading || externalLoading;

  // Check Stripe configuration in development
  useEffect(() => {
    if (process.env.NODE_ENV === "development" && !isStripeConfigured()) {
      setError(
        "Stripe is not properly configured. Please check your environment variables."
      );
    }
  }, []);

  // Handle card element changes
  const handleCardChange = (event) => {
    setCardComplete(event.complete);
    setCardError(event.error ? event.error.message : null);
    setError(null);
  };

  // Handle form submission
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      setError("Stripe has not loaded yet. Please try again.");
      return;
    }

    if (!cardComplete) {
      setError("Please complete your card information.");
      return;
    }

    setLoading(true);
    setError(null);
    setProcessingStep("Creating secure payment...");

    try {
      // Create payment intent with booking data
      const response = await fetch("/api/stripe/payment-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "create_intent",
          bookingData: bookingData || {
            serviceId: "temp-service-id",
            serviceName: "Care Service",
            duration: 2,
            location: {},
            pricing: {
              subtotal: amount * 0.85,
              taxes: amount * 0.1,
              serviceFee: amount * 0.05,
              total: amount,
            },
            currency,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage =
          errorData.error || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const { clientSecret, paymentIntentId } = await response.json();
      setProcessingStep("Processing payment...");

      // Create payment method
      const { error: paymentMethodError, paymentMethod } =
        await stripe.createPaymentMethod({
          type: "card",
          card: elements.getElement(CardElement),
        });

      if (paymentMethodError) {
        throw new Error(paymentMethodError.message);
      }

      setProcessingStep("Confirming payment...");

      // Confirm payment with 3D Secure support
      const { error: confirmError, paymentIntent } =
        await stripe.confirmCardPayment(clientSecret, {
          payment_method: paymentMethod.id,
        });

      if (confirmError) {
        // Handle 3D Secure authentication
        if (confirmError.code === "authentication_required") {
          setProcessingStep("Authentication required...");
          // The payment will be handled by Stripe's 3D Secure flow
          return;
        }
        throw new Error(confirmError.message);
      }

      if (paymentIntent.status === "succeeded") {
        setProcessingStep("Payment successful!");

        // Confirm payment on server side
        const confirmResponse = await fetch("/api/stripe/payment-intent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "confirm_payment",
            paymentIntentId: paymentIntent.id,
            paymentMethodId: paymentMethod.id,
            bookingData: bookingData || {
              serviceId: "temp-service-id",
              serviceName: "Care Service",
              duration: 2,
              location: {},
              pricing: {
                subtotal: amount * 0.85,
                taxes: amount * 0.1,
                serviceFee: amount * 0.05,
                total: amount,
              },
              currency,
            },
          }),
        });

        if (confirmResponse.ok) {
          const confirmResult = await confirmResponse.json();
          onSuccess(confirmResult);
        } else {
          // Payment succeeded but booking creation failed
          const errorData = await confirmResponse.json().catch(() => ({}));
          console.error("Booking creation failed:", errorData);
          onSuccess(paymentIntent); // Still call success since payment worked
        }
      } else {
        throw new Error("Payment was not successful");
      }
    } catch (err) {
      console.error("Payment error:", err);
      setError(err.message || "An unexpected error occurred");
      onError(err);
    } finally {
      setLoading(false);
      setProcessingStep("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Method Selection */}
      <PaymentMethodSelector
        selectedMethod={selectedMethod}
        onMethodChange={setSelectedMethod}
      />

      {/* Card Input Section */}
      {selectedMethod === "card" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Card Information
            </label>
            <div
              className={`border rounded-lg p-4 transition-all duration-200 ${
                cardError
                  ? "border-red-300 bg-red-50"
                  : cardComplete
                  ? "border-green-300 bg-green-50"
                  : "border-gray-300 bg-white hover:border-gray-400 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200"
              }`}
            >
              <CardElement
                options={cardElementOptions}
                onChange={handleCardChange}
              />
            </div>

            {/* Card validation feedback */}
            <AnimatePresence>
              {cardError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center mt-2 text-sm text-red-600"
                >
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {cardError}
                </motion.div>
              )}

              {cardComplete && !cardError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center mt-2 text-sm text-green-600"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Card information is complete
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Security Notice */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start">
              <Lock className="w-5 h-5 text-gray-600 mr-3 mt-0.5" />
              <div>
                <h5 className="text-sm font-medium text-gray-900 mb-1">
                  Secure Payment
                </h5>
                <p className="text-sm text-gray-600">
                  Your payment information is encrypted and secure. We never
                  store your card details.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Error Display */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-red-50 border border-red-200 rounded-lg p-4"
          >
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-red-600 mr-3 mt-0.5" />
              <div>
                <h5 className="text-sm font-medium text-red-800 mb-1">
                  Payment Error
                </h5>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Processing Status */}
      <AnimatePresence>
        {processingStep && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-blue-50 border border-blue-200 rounded-lg p-4"
          >
            <div className="flex items-center">
              <Loader2 className="w-5 h-5 text-blue-600 mr-3 animate-spin" />
              <p className="text-sm text-blue-800">{processingStep}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submit Button */}
      <motion.button
        type="submit"
        disabled={!stripe || !cardComplete || isLoading}
        className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
          !stripe || !cardComplete || isLoading
            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
            : "bg-blue-600 text-white hover:bg-blue-700 focus:ring-4 focus:ring-blue-200"
        }`}
        whileHover={
          !stripe || !cardComplete || isLoading ? {} : { scale: 1.02 }
        }
        whileTap={!stripe || !cardComplete || isLoading ? {} : { scale: 0.98 }}
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Processing...
          </div>
        ) : (
          <div className="flex items-center justify-center">
            <Lock className="w-5 h-5 mr-2" />
            Pay ${amount.toFixed(2)}
          </div>
        )}
      </motion.button>

      {/* Payment powered by Stripe */}
      <div className="text-center">
        <p className="text-xs text-gray-500">
          Powered by <span className="font-medium text-blue-600">Stripe</span>
        </p>
      </div>
    </form>
  );
}

// Main PaymentForm component with Elements provider
export default function PaymentForm({
  amount,
  currency = "usd",
  bookingData = null,
  onSuccess,
  onError,
  loading = false,
}) {
  // In development, show mock payment form if Stripe is not configured
  if (process.env.NODE_ENV === "development" && !isStripeConfigured()) {
    return (
      <div className="space-y-6">
        <MockPaymentForm
          amount={amount}
          currency={currency}
          onSuccess={onSuccess}
          onError={onError}
          loading={loading}
        />
        <StripeConfigNotice />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <Elements stripe={stripePromise}>
        <PaymentFormContent
          amount={amount}
          currency={currency}
          bookingData={bookingData}
          onSuccess={onSuccess}
          onError={onError}
          loading={loading}
        />
      </Elements>
    </div>
  );
}
