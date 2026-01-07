"use client";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CreditCard,
  DollarSign,
  FileText,
  Shield,
} from "lucide-react";

export default function PaymentSummary({
  booking,
  service,
  pricing,
  paymentMethod,
  onConfirm,
  onEdit,
  loading = false,
}) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(date));
  };

  const formatTime = (time) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(time));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Confirm Your Booking
        </h2>
        <p className="text-gray-600">
          Please review your booking details before confirming payment
        </p>
      </div>

      {/* Service Details */}
      <motion.div
        className="bg-white border border-gray-200 rounded-lg p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <FileText className="w-5 h-5 mr-2 text-blue-600" />
          Service Details
        </h3>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-start">
              <User className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Service</div>
                <div className="font-medium text-gray-900">{service.title}</div>
              </div>
            </div>

            <div className="flex items-start">
              <Calendar className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Date</div>
                <div className="font-medium text-gray-900">
                  {booking.scheduledDate
                    ? formatDate(booking.scheduledDate)
                    : "To be scheduled"}
                </div>
              </div>
            </div>

            <div className="flex items-start">
              <Clock className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Duration</div>
                <div className="font-medium text-gray-900">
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

            {booking.specialInstructions && (
              <div className="flex items-start">
                <FileText className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">
                    Special Instructions
                  </div>
                  <div className="font-medium text-gray-900 text-sm">
                    {booking.specialInstructions}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Edit button */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={onEdit}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors duration-200"
          >
            Edit booking details
          </button>
        </div>
      </motion.div>

      {/* Pricing Breakdown */}
      <motion.div
        className="bg-white border border-gray-200 rounded-lg p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <DollarSign className="w-5 h-5 mr-2 text-green-600" />
          Pricing Breakdown
        </h3>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">
              Service rate ({booking.duration} hours ×{" "}
              {formatCurrency(pricing.baseRate)})
            </span>
            <span className="font-medium text-gray-900">
              {formatCurrency(pricing.subtotal)}
            </span>
          </div>

          {pricing.fees > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Service fee</span>
              <span className="font-medium text-gray-900">
                {formatCurrency(pricing.fees)}
              </span>
            </div>
          )}

          {pricing.taxes > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Taxes</span>
              <span className="font-medium text-gray-900">
                {formatCurrency(pricing.taxes)}
              </span>
            </div>
          )}

          <div className="border-t border-gray-200 pt-3">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold text-gray-900">Total</span>
              <span className="text-xl font-bold text-blue-600">
                {formatCurrency(pricing.total)}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Payment Method */}
      <motion.div
        className="bg-white border border-gray-200 rounded-lg p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-purple-600" />
          Payment Method
        </h3>

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-12 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded flex items-center justify-center mr-3">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-medium text-gray-900">
                {paymentMethod?.brand?.toUpperCase() || "Credit Card"} ending in{" "}
                {paymentMethod?.last4 || "****"}
              </div>
              <div className="text-sm text-gray-600">
                Expires {paymentMethod?.exp_month || "**"}/
                {paymentMethod?.exp_year || "**"}
              </div>
            </div>
          </div>
          <button
            onClick={onEdit}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors duration-200"
          >
            Change
          </button>
        </div>
      </motion.div>

      {/* Security Notice */}
      <motion.div
        className="bg-blue-50 border border-blue-200 rounded-lg p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="flex items-start">
          <Shield className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-900 mb-1">
              Secure Payment
            </h4>
            <p className="text-sm text-blue-800">
              Your payment information is encrypted and secure. You will be
              charged only after the service is confirmed.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Confirmation Button */}
      <motion.div
        className="pt-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <button
          onClick={onConfirm}
          disabled={loading}
          className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all duration-200 ${
            loading
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-blue-600 text-white hover:bg-blue-700 focus:ring-4 focus:ring-blue-200"
          }`}
        >
          {loading ? (
            <div className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-2" />
              Processing Payment...
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <Shield className="w-5 h-5 mr-2" />
              Confirm & Pay {formatCurrency(pricing.total)}
            </div>
          )}
        </button>
      </motion.div>

      {/* Terms and conditions */}
      <div className="text-center">
        <p className="text-xs text-gray-500">
          By confirming this booking, you agree to our{" "}
          <a href="/terms" className="text-blue-600 hover:underline">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="/privacy" className="text-blue-600 hover:underline">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}
