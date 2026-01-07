"use client";
import { motion } from "framer-motion";
import {
  Download,
  Print,
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  FileText,
  Building,
  Mail,
  Phone,
} from "lucide-react";

export default function PaymentReceipt({
  booking,
  payment,
  service,
  onDownload,
  onPrint,
  className = "",
}) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount / 100); // Stripe amounts are in cents
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  const receiptNumber = `RCP-${payment.id.slice(-8).toUpperCase()}`;

  return (
    <motion.div
      className={`max-w-2xl mx-auto bg-white ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header with actions */}
      <div className="flex justify-between items-center mb-8 no-print">
        <h1 className="text-2xl font-bold text-gray-900">Payment Receipt</h1>
        <div className="flex space-x-3">
          <button
            onClick={onPrint}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
          >
            <Print className="w-4 h-4 mr-2" />
            Print
          </button>
          <button
            onClick={onDownload}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Receipt Content */}
      <div className="border border-gray-200 rounded-lg p-8 print:border-0 print:shadow-none">
        {/* Company Header */}
        <div className="text-center mb-8 pb-6 border-b border-gray-200">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
              <Building className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Care.xyz</h2>
              <p className="text-sm text-gray-600">
                Professional Care Services
              </p>
            </div>
          </div>
          <div className="text-sm text-gray-600 space-y-1">
            <p>123 Care Street, Healthcare City, HC 12345</p>
            <p>Phone: +1 (555) 123-4567 | Email: support@care.xyz</p>
          </div>
        </div>

        {/* Receipt Details */}
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          {/* Receipt Info */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Receipt Details
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Receipt Number:</span>
                <span className="font-medium text-gray-900">
                  {receiptNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Date:</span>
                <span className="font-medium text-gray-900">
                  {formatDate(payment.created * 1000)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Method:</span>
                <span className="font-medium text-gray-900">
                  {payment.payment_method?.card?.brand?.toUpperCase() || "Card"}{" "}
                  ****
                  {payment.payment_method?.card?.last4 || "****"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Transaction ID:</span>
                <span className="font-medium text-gray-900 font-mono text-xs">
                  {payment.id}
                </span>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Customer Information
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Name:</span>
                <span className="font-medium text-gray-900">
                  {booking.userName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Email:</span>
                <span className="font-medium text-gray-900">
                  {booking.userEmail}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Booking ID:</span>
                <span className="font-medium text-gray-900">
                  #{booking.id || "BOOK-" + Date.now()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Service Details */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FileText className="w-5 h-5 mr-2 text-blue-600" />
            Service Details
          </h3>

          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-start">
                  <Calendar className="w-4 h-4 text-gray-400 mr-2 mt-0.5" />
                  <div>
                    <div className="text-xs text-gray-600">Service</div>
                    <div className="font-medium text-gray-900">
                      {service.title}
                    </div>
                  </div>
                </div>

                <div className="flex items-start">
                  <Clock className="w-4 h-4 text-gray-400 mr-2 mt-0.5" />
                  <div>
                    <div className="text-xs text-gray-600">Duration</div>
                    <div className="font-medium text-gray-900">
                      {booking.duration} hours
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start">
                  <MapPin className="w-4 h-4 text-gray-400 mr-2 mt-0.5" />
                  <div>
                    <div className="text-xs text-gray-600">
                      Service Location
                    </div>
                    <div className="font-medium text-gray-900">
                      {booking.location.area}, {booking.location.city}
                    </div>
                    <div className="text-xs text-gray-500">
                      {booking.location.division}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Breakdown */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <CreditCard className="w-5 h-5 mr-2 text-green-600" />
            Payment Breakdown
          </h3>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">
                  Service Rate ({booking.duration} hours × ${booking.hourlyRate}
                  /hour)
                </span>
                <span className="font-medium text-gray-900">
                  ${(booking.duration * booking.hourlyRate).toFixed(2)}
                </span>
              </div>

              {/* Add service fees if any */}
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Service Fee</span>
                <span className="font-medium text-gray-900">$0.00</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Taxes & Fees</span>
                <span className="font-medium text-gray-900">$0.00</span>
              </div>

              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-900">
                    Total Paid
                  </span>
                  <span className="text-xl font-bold text-green-600">
                    {formatCurrency(payment.amount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Status */}
        <div className="mb-8">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                <CreditCard className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <div className="font-semibold text-green-900">
                  Payment Successful
                </div>
                <div className="text-sm text-green-800">
                  Your payment has been processed and your booking is confirmed.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 pt-6 text-center">
          <p className="text-sm text-gray-600 mb-2">
            Thank you for choosing Care.xyz for your care needs!
          </p>
          <p className="text-xs text-gray-500">
            This is an official receipt for your payment. Please keep it for
            your records.
          </p>
          <div className="mt-4 flex items-center justify-center space-x-4 text-xs text-gray-500">
            <div className="flex items-center">
              <Phone className="w-3 h-3 mr-1" />
              +1 (555) 123-4567
            </div>
            <div className="flex items-center">
              <Mail className="w-3 h-3 mr-1" />
              support@care.xyz
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
