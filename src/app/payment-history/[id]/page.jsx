"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  CreditCard,
  Calendar,
  DollarSign,
  FileText,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  Flag,
  MessageSquare,
  ExternalLink,
} from "lucide-react";

export default function PaymentDetailsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const paymentId = params.id;

  const [payment, setPayment] = useState(null);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [disputeForm, setDisputeForm] = useState({
    reason: "",
    description: "",
    evidence: [],
  });
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [submittingDispute, setSubmittingDispute] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // Fetch payment details
  useEffect(() => {
    if (session?.user?.id && paymentId) {
      fetchPaymentDetails();
    }
  }, [session, paymentId]);

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/payments/${paymentId}`);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Payment not found");
        }
        throw new Error("Failed to fetch payment details");
      }

      const data = await response.json();
      setPayment(data.payment);
      setBooking(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadReceipt = async () => {
    try {
      const response = await fetch(`/api/payments/${paymentId}/receipt`);

      if (!response.ok) {
        throw new Error("Failed to download receipt");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `receipt-${paymentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading receipt:", err);
      alert("Failed to download receipt. Please try again.");
    }
  };

  const submitDispute = async () => {
    try {
      setSubmittingDispute(true);

      const response = await fetch(`/api/payments/${paymentId}/dispute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(disputeForm),
      });

      if (!response.ok) {
        throw new Error("Failed to submit dispute");
      }

      const data = await response.json();

      // Update payment with dispute information
      setPayment((prev) => ({
        ...prev,
        status: "disputed",
        metadata: {
          ...prev.metadata,
          disputeId: data.disputeId,
          disputeStatus: "submitted",
        },
      }));

      setShowDisputeForm(false);
      setDisputeForm({ reason: "", description: "", evidence: [] });

      alert(
        "Dispute submitted successfully. We will review your case and get back to you within 5-7 business days."
      );
    } catch (err) {
      console.error("Error submitting dispute:", err);
      alert("Failed to submit dispute. Please try again.");
    } finally {
      setSubmittingDispute(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "succeeded":
        return <CheckCircle className="w-6 h-6 text-green-500" />;
      case "failed":
        return <XCircle className="w-6 h-6 text-red-500" />;
      case "pending":
        return <Clock className="w-6 h-6 text-yellow-500" />;
      case "refunded":
        return <RefreshCw className="w-6 h-6 text-blue-500" />;
      case "disputed":
        return <Flag className="w-6 h-6 text-orange-500" />;
      default:
        return <AlertCircle className="w-6 h-6 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "succeeded":
        return "bg-green-100 text-green-800 border-green-200";
      case "failed":
        return "bg-red-100 text-red-800 border-red-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "refunded":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "disputed":
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatAmount = (amount, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount);
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => router.push("/payment-history")}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Payment History
          </button>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Payment Not Found
          </h2>
          <p className="text-gray-600 mb-4">
            The requested payment could not be found.
          </p>
          <button
            onClick={() => router.push("/payment-history")}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Payment History
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => router.push("/payment-history")}
            className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Payment History
          </button>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Payment Details
          </h1>
          <p className="text-gray-600">Payment #{payment._id.slice(-8)}</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Payment Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Payment Status Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Payment Status
                </h2>
                <div
                  className={`flex items-center px-4 py-2 rounded-full border ${getStatusColor(
                    payment.status
                  )}`}
                >
                  {getStatusIcon(payment.status)}
                  <span className="ml-2 font-semibold">
                    {payment.status.charAt(0).toUpperCase() +
                      payment.status.slice(1)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount
                  </label>
                  <div className="text-3xl font-bold text-gray-900">
                    {formatAmount(payment.amount, payment.currency)}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Date
                  </label>
                  <div className="text-lg text-gray-900">
                    {formatDate(payment.createdAt)}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <div className="flex items-center">
                    <CreditCard className="w-5 h-5 text-gray-400 mr-2" />
                    <span className="text-gray-900">
                      {payment.paymentMethod?.brand} ••••{" "}
                      {payment.paymentMethod?.last4}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Transaction ID
                  </label>
                  <div className="text-gray-900 font-mono text-sm">
                    {payment.stripePaymentIntentId}
                  </div>
                </div>
              </div>

              {/* Refund Information */}
              {payment.refunds && payment.refunds.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Refunds
                  </h3>
                  <div className="space-y-3">
                    {payment.refunds.map((refund, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center p-3 bg-blue-50 rounded-lg"
                      >
                        <div>
                          <div className="font-medium text-blue-900">
                            {formatAmount(refund.amount, refund.currency)}
                          </div>
                          <div className="text-sm text-blue-700">
                            {refund.reason} • {formatDate(refund.createdAt)}
                          </div>
                        </div>
                        <div className="text-sm font-medium text-blue-800 capitalize">
                          {refund.status}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>

            {/* Booking Details */}
            {booking && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-2xl shadow-lg p-6"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  Booking Details
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service
                    </label>
                    <div className="text-lg text-gray-900">
                      {booking.serviceName}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Duration
                    </label>
                    <div className="text-lg text-gray-900">
                      {booking.duration} hours
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scheduled Date
                    </label>
                    <div className="flex items-center">
                      <Calendar className="w-5 h-5 text-gray-400 mr-2" />
                      <span className="text-gray-900">
                        {formatDate(booking.scheduledDate)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Booking Status
                    </label>
                    <div className="text-lg text-gray-900 capitalize">
                      {booking.status}
                    </div>
                  </div>
                </div>

                {booking.location && (
                  <div className="mt-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <div className="text-gray-900">
                      {booking.location.address}, {booking.location.area},{" "}
                      {booking.location.city}
                    </div>
                  </div>
                )}

                {booking.specialInstructions && (
                  <div className="mt-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Special Instructions
                    </label>
                    <div className="text-gray-900 bg-gray-50 p-3 rounded-lg">
                      {booking.specialInstructions}
                    </div>
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => router.push(`/my-bookings/${booking._id}`)}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Full Booking Details
                  </button>
                </div>
              </motion.div>
            )}

            {/* Dispute Section */}
            {payment.status === "succeeded" && !payment.metadata?.disputeId && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl shadow-lg p-6"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Need Help?
                </h2>
                <p className="text-gray-600 mb-4">
                  If you have any issues with this payment or the associated
                  service, you can file a dispute.
                </p>

                {!showDisputeForm ? (
                  <button
                    onClick={() => setShowDisputeForm(true)}
                    className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Flag className="w-4 h-4 mr-2" />
                    File a Dispute
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Reason for Dispute
                      </label>
                      <select
                        value={disputeForm.reason}
                        onChange={(e) =>
                          setDisputeForm((prev) => ({
                            ...prev,
                            reason: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select a reason</option>
                        <option value="service_not_provided">
                          Service Not Provided
                        </option>
                        <option value="service_unsatisfactory">
                          Service Unsatisfactory
                        </option>
                        <option value="billing_error">Billing Error</option>
                        <option value="unauthorized_charge">
                          Unauthorized Charge
                        </option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        value={disputeForm.description}
                        onChange={(e) =>
                          setDisputeForm((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        rows={4}
                        placeholder="Please provide details about your dispute..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div className="flex space-x-3">
                      <button
                        onClick={submitDispute}
                        disabled={
                          !disputeForm.reason ||
                          !disputeForm.description ||
                          submittingDispute
                        }
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {submittingDispute ? "Submitting..." : "Submit Dispute"}
                      </button>
                      <button
                        onClick={() => setShowDisputeForm(false)}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Existing Dispute Information */}
            {payment.metadata?.disputeId && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-orange-50 border border-orange-200 rounded-2xl p-6"
              >
                <div className="flex items-center mb-4">
                  <Flag className="w-6 h-6 text-orange-500 mr-3" />
                  <h2 className="text-xl font-bold text-orange-900">
                    Dispute Filed
                  </h2>
                </div>
                <p className="text-orange-800 mb-4">
                  A dispute has been filed for this payment. We are reviewing
                  your case and will get back to you within 5-7 business days.
                </p>
                <div className="bg-white p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Dispute ID</div>
                  <div className="font-mono text-sm text-gray-900">
                    {payment.metadata.disputeId}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-2xl shadow-lg p-6"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4">Actions</h3>
              <div className="space-y-3">
                {payment.status === "succeeded" && (
                  <button
                    onClick={downloadReceipt}
                    className="w-full inline-flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Receipt
                  </button>
                )}

                <button
                  onClick={() => router.push("/payment-history")}
                  className="w-full inline-flex items-center justify-center px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to History
                </button>

                <button
                  onClick={() => router.push("/contact")}
                  className="w-full inline-flex items-center justify-center px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Contact Support
                </button>
              </div>
            </motion.div>

            {/* Payment Summary */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl shadow-lg p-6"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Payment Summary
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900">
                    {formatAmount(payment.amount, payment.currency)}
                  </span>
                </div>
                {payment.refunds && payment.refunds.length > 0 && (
                  <div className="flex justify-between text-blue-600">
                    <span>Total Refunded</span>
                    <span>
                      -
                      {formatAmount(
                        payment.refunds.reduce((sum, r) => sum + r.amount, 0),
                        payment.currency
                      )}
                    </span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between font-bold text-lg">
                    <span className="text-gray-900">Net Amount</span>
                    <span className="text-gray-900">
                      {formatAmount(
                        payment.amount -
                          (payment.refunds?.reduce(
                            (sum, r) => sum + r.amount,
                            0
                          ) || 0),
                        payment.currency
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
