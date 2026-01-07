"use client";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  MapPin,
  User,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
} from "lucide-react";

const StatusBadge = ({ status }) => {
  const statusConfig = {
    Pending: {
      color: "bg-yellow-100 text-yellow-800 border-yellow-200",
      icon: AlertCircle,
    },
    Confirmed: {
      color: "bg-blue-100 text-blue-800 border-blue-200",
      icon: CheckCircle,
    },
    Completed: {
      color: "bg-green-100 text-green-800 border-green-200",
      icon: CheckCircle,
    },
    Cancelled: {
      color: "bg-red-100 text-red-800 border-red-200",
      icon: XCircle,
    },
  };

  const config = statusConfig[status] || statusConfig.Pending;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}
    >
      <Icon className="w-3 h-3 mr-1" />
      {status}
    </span>
  );
};

const BookingCard = ({ booking }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <motion.div
      className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors duration-200"
      whileHover={{ scale: 1.01 }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h4 className="font-medium text-gray-900 mb-1">
            {booking.serviceName || "Care Service"}
          </h4>
          <div className="flex items-center text-sm text-gray-600 space-x-4">
            <div className="flex items-center">
              <User className="w-4 h-4 mr-1" />
              {booking.userName || "Unknown User"}
            </div>
            <div className="flex items-center">
              <Clock className="w-4 h-4 mr-1" />
              {booking.duration || 0}h
            </div>
          </div>
        </div>
        <StatusBadge status={booking.status || "Pending"} />
      </div>

      <div className="space-y-2 text-sm text-gray-600">
        <div className="flex items-center">
          <Calendar className="w-4 h-4 mr-2" />
          <span>
            {formatDate(booking.createdAt)} at {formatTime(booking.createdAt)}
          </span>
        </div>

        {booking.location && (
          <div className="flex items-center">
            <MapPin className="w-4 h-4 mr-2" />
            <span>
              {booking.location.area}, {booking.location.city}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <DollarSign className="w-4 h-4 mr-2" />
            <span className="font-medium">
              ${booking.totalCost || booking.pricing?.total || 0}
            </span>
          </div>

          <button className="flex items-center text-blue-600 hover:text-blue-700 transition-colors duration-200">
            <Eye className="w-4 h-4 mr-1" />
            View Details
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default function RecentBookings({ bookings, loading }) {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recent Bookings
        </h3>
        <div className="space-y-4">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="bg-gray-200 h-24 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="bg-white p-6 rounded-lg shadow-sm border border-gray-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Bookings</h3>
        <button className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors duration-200">
          View All
        </button>
      </div>

      <div className="space-y-4">
        {bookings && bookings.length > 0 ? (
          bookings.map((booking, index) => (
            <BookingCard key={booking.id || index} booking={booking} />
          ))
        ) : (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No recent bookings found</p>
            <p className="text-sm text-gray-400 mt-1">
              Bookings will appear here once users start making reservations
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
