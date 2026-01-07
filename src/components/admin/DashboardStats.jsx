"use client";
import { motion } from "framer-motion";
import {
  Users,
  Calendar,
  DollarSign,
  Clock,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

const StatCard = ({
  title,
  value,
  icon: Icon,
  change,
  changeType,
  loading,
}) => {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="animate-pulse">
          <div className="flex items-center justify-between mb-4">
            <div className="w-8 h-8 bg-gray-200 rounded"></div>
            <div className="w-16 h-4 bg-gray-200 rounded"></div>
          </div>
          <div className="w-24 h-8 bg-gray-200 rounded mb-2"></div>
          <div className="w-20 h-4 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="p-2 bg-blue-50 rounded-lg">
          <Icon className="w-6 h-6 text-blue-600" />
        </div>
        {change !== undefined && (
          <div
            className={`flex items-center space-x-1 text-sm ${
              changeType === "increase" ? "text-green-600" : "text-red-600"
            }`}
          >
            {changeType === "increase" ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span>{Math.abs(change)}%</span>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-1">{value}</h3>
        <p className="text-sm text-gray-600">{title}</p>
      </div>
    </motion.div>
  );
};

export default function DashboardStats({ stats, loading }) {
  const statsData = [
    {
      title: "Total Users",
      value: loading ? "..." : stats.totalUsers?.toLocaleString() || "0",
      icon: Users,
      change: 12,
      changeType: "increase",
    },
    {
      title: "Total Bookings",
      value: loading ? "..." : stats.totalBookings?.toLocaleString() || "0",
      icon: Calendar,
      change: 8,
      changeType: "increase",
    },
    {
      title: "Total Revenue",
      value: loading
        ? "..."
        : `$${stats.totalRevenue?.toLocaleString() || "0"}`,
      icon: DollarSign,
      change: 15,
      changeType: "increase",
    },
    {
      title: "Active Bookings",
      value: loading ? "..." : stats.activeBookings?.toLocaleString() || "0",
      icon: Clock,
      change: -3,
      changeType: "decrease",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statsData.map((stat, index) => (
        <StatCard key={stat.title} {...stat} loading={loading} />
      ))}
    </div>
  );
}
