"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  Search,
  Filter,
  Eye,
  Edit,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  MapPin,
  User,
  DollarSign,
  Phone,
  Mail,
} from "lucide-react";

const StatusBadge = ({ status, onStatusChange, bookingId }) => {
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
    <div className="relative">
      <select
        value={status}
        onChange={(e) => onStatusChange(bookingId, e.target.value)}
        className={`appearance-none pl-6 pr-8 py-1 rounded-full text-xs font-medium border cursor-pointer ${config.color}`}
      >
        <option value="Pending">Pending</option>
        <option value="Confirmed">Confirmed</option>
        <option value="Completed">Completed</option>
        <option value="Cancelled">Cancelled</option>
      </select>
      <Icon className="w-3 h-3 absolute left-2 top-1/2 transform -translate-y-1/2 pointer-events-none" />
    </div>
  );
};

const BookingCard = ({ booking, onView, onStatusChange }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <motion.div
      className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
      whileHover={{ scale: 1.01 }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-1">
            {booking.serviceName || "Care Service"}
          </h3>
          <p className="text-sm text-gray-600">
            Booking #{booking.id?.slice(-8) || "12345678"}
          </p>
        </div>
        <StatusBadge
          status={booking.status || "Pending"}
          onStatusChange={onStatusChange}
          bookingId={booking.id}
        />
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <User className="w-4 h-4 mr-2" />
          <span>{booking.userName || "Unknown User"}</span>
          <span className="mx-2">•</span>
          <Mail className="w-4 h-4 mr-1" />
          <span>{booking.userEmail || "No email"}</span>
        </div>

        <div className="flex items-center text-sm text-gray-600">
          <Calendar className="w-4 h-4 mr-2" />
          <span>{formatDate(booking.createdAt || new Date())}</span>
          <span className="mx-2">•</span>
          <Clock className="w-4 h-4 mr-1" />
          <span>{booking.duration || 0} hours</span>
        </div>

        {booking.location && (
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-2" />
            <span>
              {booking.location.area}, {booking.location.city},{" "}
              {booking.location.division}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center text-sm text-gray-600">
            <DollarSign className="w-4 h-4 mr-2" />
            <span className="font-semibold text-gray-900">
              ${booking.totalCost || booking.pricing?.total || 0}
            </span>
          </div>

          <button
            onClick={() => onView(booking)}
            className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 transition-colors duration-200"
          >
            <Eye className="w-4 h-4" />
            <span className="text-sm font-medium">View Details</span>
          </button>
        </div>
      </div>

      {booking.specialInstructions && (
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="text-xs text-gray-600 font-medium mb-1">
            Special Instructions:
          </p>
          <p className="text-sm text-gray-700 line-clamp-2">
            {booking.specialInstructions}
          </p>
        </div>
      )}
    </motion.div>
  );
};

const BookingModal = ({ booking, isOpen, onClose }) => {
  if (!isOpen || !booking) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900">
            Booking Details
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors duration-200 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="space-y-6">
          {/* Service Information */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-3">
              Service Information
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-gray-600 mb-1">Service</label>
                <p className="font-medium text-gray-900">
                  {booking.serviceName}
                </p>
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Duration</label>
                <p className="font-medium text-gray-900">
                  {booking.duration} hours
                </p>
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Status</label>
                <StatusBadge status={booking.status} />
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Total Cost</label>
                <p className="font-medium text-gray-900">
                  ${booking.totalCost || booking.pricing?.total || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Customer Information */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-3">
              Customer Information
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-gray-600 mb-1">Name</label>
                <p className="font-medium text-gray-900">{booking.userName}</p>
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Email</label>
                <p className="font-medium text-gray-900">{booking.userEmail}</p>
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Phone</label>
                <p className="font-medium text-gray-900">
                  {booking.userPhone || "Not provided"}
                </p>
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Booking Date</label>
                <p className="font-medium text-gray-900">
                  {formatDate(booking.createdAt)}
                </p>
              </div>
            </div>
          </div>

          {/* Location Information */}
          {booking.location && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-3">
                Service Location
              </h4>
              <div className="text-sm space-y-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-600 mb-1">Division</label>
                    <p className="font-medium text-gray-900">
                      {booking.location.division}
                    </p>
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1">District</label>
                    <p className="font-medium text-gray-900">
                      {booking.location.district}
                    </p>
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1">City</label>
                    <p className="font-medium text-gray-900">
                      {booking.location.city}
                    </p>
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1">Area</label>
                    <p className="font-medium text-gray-900">
                      {booking.location.area}
                    </p>
                  </div>
                </div>
                {booking.location.address && (
                  <div>
                    <label className="block text-gray-600 mb-1">
                      Complete Address
                    </label>
                    <p className="font-medium text-gray-900">
                      {booking.location.address}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Special Instructions */}
          {booking.specialInstructions && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-3">
                Special Instructions
              </h4>
              <p className="text-sm text-gray-700">
                {booking.specialInstructions}
              </p>
            </div>
          )}

          {/* Payment Information */}
          {booking.pricing && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-3">
                Payment Breakdown
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">
                    ${booking.pricing.subtotal || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Service Fee:</span>
                  <span className="font-medium">
                    ${booking.pricing.serviceFee || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Taxes:</span>
                  <span className="font-medium">
                    ${booking.pricing.taxes || 0}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2 font-semibold">
                  <span>Total:</span>
                  <span>${booking.pricing.total || 0}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex space-x-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            Close
          </button>
          <button className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200">
            Contact Customer
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default function BookingManagement() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/bookings");
      if (response.ok) {
        const data = await response.json();
        // Ensure data is an array
        setBookings(Array.isArray(data) ? data : data.bookings || []);
      } else {
        console.warn("Bookings API not available, using mock data");
        // Mock data for development
        setBookings([
          {
            id: "booking_1",
            serviceName: "Baby Care",
            userName: "John Doe",
            userEmail: "john@example.com",
            duration: 4,
            status: "Confirmed",
            totalCost: 120,
            createdAt: "2024-01-15T10:30:00Z",
            location: {
              division: "Dhaka",
              district: "Dhaka",
              city: "Dhaka",
              area: "Gulshan",
              address: "House 123, Road 45, Gulshan 2",
            },
            specialInstructions: "Please bring baby formula and diapers",
            pricing: {
              subtotal: 100,
              serviceFee: 5,
              taxes: 15,
              total: 120,
            },
          },
          {
            id: "booking_2",
            serviceName: "Elderly Care",
            userName: "Jane Smith",
            userEmail: "jane@example.com",
            duration: 6,
            status: "Pending",
            totalCost: 180,
            createdAt: "2024-01-16T14:20:00Z",
            location: {
              division: "Dhaka",
              district: "Dhaka",
              city: "Dhaka",
              area: "Dhanmondi",
              address: "Apartment 5B, Building 12, Dhanmondi",
            },
            specialInstructions:
              "Patient has mobility issues, needs assistance with walking",
            pricing: {
              subtotal: 150,
              serviceFee: 7.5,
              taxes: 22.5,
              total: 180,
            },
          },
        ]);
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
      // Set empty array on error to prevent filter issues
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (bookingId, newStatus) => {
    try {
      // Update local state immediately for better UX
      setBookings((prev) =>
        (Array.isArray(prev) ? prev : []).map((booking) =>
          booking.id === bookingId ? { ...booking, status: newStatus } : booking
        )
      );

      // Make API call to update status
      const response = await fetch(`/api/admin/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        // Revert on error
        fetchBookings();
        throw new Error("Failed to update booking status");
      }
    } catch (error) {
      console.error("Error updating booking status:", error);
    }
  };

  const handleViewBooking = (booking) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  const filteredBookings = (Array.isArray(bookings) ? bookings : []).filter(
    (booking) => {
      const matchesSearch =
        booking.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.serviceName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.id?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || booking.status === statusFilter;

      return matchesSearch && matchesStatus;
    }
  );

  const getStatusCounts = () => {
    const safeBookings = Array.isArray(bookings) ? bookings : [];
    return {
      all: safeBookings.length,
      Pending: safeBookings.filter((b) => b.status === "Pending").length,
      Confirmed: safeBookings.filter((b) => b.status === "Confirmed").length,
      Completed: safeBookings.filter((b) => b.status === "Completed").length,
      Cancelled: safeBookings.filter((b) => b.status === "Cancelled").length,
    };
  };

  const statusCounts = getStatusCounts();

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">
            Booking Management
          </h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, index) => (
            <div key={`booking-skeleton-${index}`} className="animate-pulse">
              <div className="bg-gray-200 h-64 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Booking Management</h1>
        <button
          onClick={fetchBookings}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          Refresh
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search bookings by customer, service, or booking ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">All Status ({statusCounts.all})</option>
          <option value="Pending">Pending ({statusCounts.Pending})</option>
          <option value="Confirmed">
            Confirmed ({statusCounts.Confirmed})
          </option>
          <option value="Completed">
            Completed ({statusCounts.Completed})
          </option>
          <option value="Cancelled">
            Cancelled ({statusCounts.Cancelled})
          </option>
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {Object.entries(statusCounts).map(([status, count]) => (
          <div
            key={status}
            className="bg-white p-4 rounded-lg shadow-sm border border-gray-200"
          >
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{count}</p>
              <p className="text-sm text-gray-600 capitalize">
                {status === "all" ? "Total Bookings" : status}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Bookings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBookings.map((booking) => (
          <BookingCard
            key={booking.id || booking._id || `booking-${Math.random()}`}
            booking={booking}
            onView={handleViewBooking}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>

      {filteredBookings.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No bookings found
          </h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== "all"
              ? "Try adjusting your search or filter criteria"
              : "No bookings have been made yet"}
          </p>
        </div>
      )}

      {/* Booking Modal */}
      <BookingModal
        booking={selectedBooking}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
