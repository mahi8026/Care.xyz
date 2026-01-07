"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Calendar,
  CreditCard,
  Settings,
  TrendingUp,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  BarChart3,
  PieChart,
  Activity,
} from "lucide-react";
import AdminSidebar from "./AdminSidebar";
import DashboardStats from "./DashboardStats";
import RecentBookings from "./RecentBookings";
import PaymentAnalytics from "./PaymentAnalytics";
import UserManagement from "./UserManagement";
import BookingManagement from "./BookingManagement";
import ServiceManagement from "./ServiceManagement";

export default function AdminDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalUsers: 0,
      totalBookings: 0,
      totalRevenue: 0,
      activeBookings: 0,
    },
    recentBookings: [],
    paymentAnalytics: {},
    loading: true,
    error: null,
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setDashboardData((prev) => ({ ...prev, loading: true, error: null }));

      // Fetch dashboard statistics with error handling
      const statsPromise = fetch("/api/admin/stats").then(async (res) => {
        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(`Stats API error: ${res.status} - ${errorText}`);
        }
        return res.json();
      });

      const bookingsPromise = fetch("/api/admin/bookings?limit=5").then(
        async (res) => {
          if (!res.ok) {
            const errorText = await res.text();
            console.warn(`Bookings API error: ${res.status} - ${errorText}`);
            return { bookings: [] }; // Return empty array instead of throwing
          }
          return res.json();
        }
      );

      const paymentsPromise = fetch("/api/admin/payments/analytics").then(
        async (res) => {
          if (!res.ok) {
            const errorText = await res.text();
            console.warn(`Payments API error: ${res.status} - ${errorText}`);
            return {}; // Return empty object instead of throwing
          }
          return res.json();
        }
      );

      // Wait for all promises with individual error handling
      const [stats, bookingsResponse, paymentAnalytics] =
        await Promise.allSettled([
          statsPromise,
          bookingsPromise,
          paymentsPromise,
        ]);

      // Process results
      const finalStats =
        stats.status === "fulfilled"
          ? stats.value
          : {
              totalUsers: 0,
              totalBookings: 0,
              totalRevenue: 0,
              activeBookings: 0,
            };

      const finalBookings =
        bookingsResponse.status === "fulfilled"
          ? bookingsResponse.value.bookings || []
          : [];

      const finalAnalytics =
        paymentAnalytics.status === "fulfilled" ? paymentAnalytics.value : {};

      setDashboardData({
        stats: finalStats,
        recentBookings: finalBookings,
        paymentAnalytics: finalAnalytics,
        loading: false,
        error: stats.status === "rejected" ? stats.reason.message : null,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      setDashboardData((prev) => ({
        ...prev,
        loading: false,
        error: error.message || "Failed to load dashboard data",
      }));
    }
  };

  const renderContent = () => {
    if (dashboardData.error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Dashboard Error
            </h3>
            <p className="text-gray-600 mb-4">{dashboardData.error}</p>
            <button
              onClick={fetchDashboardData}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-bold text-gray-900">
                Dashboard Overview
              </h1>
              <button
                onClick={fetchDashboardData}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                disabled={dashboardData.loading}
              >
                {dashboardData.loading ? "Loading..." : "Refresh Data"}
              </button>
            </div>

            <DashboardStats
              stats={dashboardData.stats}
              loading={dashboardData.loading}
            />

            <div className="grid lg:grid-cols-2 gap-6">
              <RecentBookings
                bookings={dashboardData.recentBookings}
                loading={dashboardData.loading}
              />
              <PaymentAnalytics
                analytics={dashboardData.paymentAnalytics}
                loading={dashboardData.loading}
              />
            </div>
          </div>
        );

      case "users":
        return <UserManagement />;

      case "bookings":
        return <BookingManagement />;

      case "services":
        return <ServiceManagement />;

      default:
        return (
          <div className="flex items-center justify-center h-64">
            <p className="text-gray-500">Select a section from the sidebar</p>
          </div>
        );
    }
  };

  // Add error boundary for the entire component
  try {
    return (
      <div className="flex h-screen bg-gray-50">
        {/* Sidebar */}
        <AdminSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
        />

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto">
            <div className="p-6">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                {renderContent()}
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error("AdminDashboard render error:", error);
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Dashboard Error
          </h2>
          <p className="text-gray-600 mb-4">
            There was an error loading the admin dashboard.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}
