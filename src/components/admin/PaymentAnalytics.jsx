"use client";
import { motion } from "framer-motion";
import {
  CreditCard,
  TrendingUp,
  DollarSign,
  PieChart,
  BarChart3,
  Calendar,
} from "lucide-react";

const MetricCard = ({ title, value, subtitle, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
      <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-900">{value}</p>
        <p className="text-xs text-gray-600">{title}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};

const PaymentMethodChart = ({ data }) => {
  const methods = [
    { name: "Credit Card", value: 85, color: "bg-blue-500" },
    { name: "Debit Card", value: 12, color: "bg-green-500" },
    { name: "Digital Wallet", value: 3, color: "bg-purple-500" },
  ];

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-gray-900">Payment Methods</h4>
      {methods.map((method) => (
        <div key={method.name} className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${method.color}`}></div>
          <div className="flex-1 flex items-center justify-between">
            <span className="text-sm text-gray-600">{method.name}</span>
            <span className="text-sm font-medium text-gray-900">
              {method.value}%
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

const RevenueChart = ({ data }) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const revenues = [4200, 5100, 4800, 6200, 5800, 7100];
  const maxRevenue = Math.max(...revenues);

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-gray-900">Monthly Revenue</h4>
      <div className="flex items-end space-x-2 h-32">
        {months.map((month, index) => {
          const height = (revenues[index] / maxRevenue) * 100;
          return (
            <div key={month} className="flex-1 flex flex-col items-center">
              <div className="w-full bg-gray-200 rounded-t relative">
                <div
                  className="bg-blue-500 rounded-t transition-all duration-500"
                  style={{ height: `${height}%` }}
                ></div>
              </div>
              <span className="text-xs text-gray-600 mt-1">{month}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function PaymentAnalytics({ analytics, loading }) {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Payment Analytics
        </h3>
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-200 h-16 rounded-lg"></div>
            <div className="bg-gray-200 h-16 rounded-lg"></div>
          </div>
          <div className="bg-gray-200 h-32 rounded-lg"></div>
        </div>
      </div>
    );
  }

  const mockAnalytics = {
    totalRevenue: 45600,
    monthlyGrowth: 12.5,
    totalTransactions: 234,
    averageTransaction: 195,
    successRate: 98.2,
    ...analytics,
  };

  return (
    <motion.div
      className="bg-white p-6 rounded-lg shadow-sm border border-gray-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">
          Payment Analytics
        </h3>
        <button className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors duration-200">
          View Details
        </button>
      </div>

      <div className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <MetricCard
            title="Total Revenue"
            value={`$${mockAnalytics.totalRevenue.toLocaleString()}`}
            subtitle={`+${mockAnalytics.monthlyGrowth}% this month`}
            icon={DollarSign}
            color="green"
          />
          <MetricCard
            title="Transactions"
            value={mockAnalytics.totalTransactions.toLocaleString()}
            subtitle={`$${mockAnalytics.averageTransaction} avg`}
            icon={CreditCard}
            color="blue"
          />
        </div>

        {/* Success Rate */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-900">
              Success Rate
            </span>
            <span className="text-sm font-bold text-green-600">
              {mockAnalytics.successRate}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${mockAnalytics.successRate}%` }}
            ></div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <PaymentMethodChart data={mockAnalytics.paymentMethods} />
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <RevenueChart data={mockAnalytics.monthlyRevenue} />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex space-x-3">
          <button className="flex-1 flex items-center justify-center space-x-2 py-2 px-4 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors duration-200">
            <BarChart3 className="w-4 h-4" />
            <span className="text-sm font-medium">View Reports</span>
          </button>
          <button className="flex-1 flex items-center justify-center space-x-2 py-2 px-4 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors duration-200">
            <Calendar className="w-4 h-4" />
            <span className="text-sm font-medium">Export Data</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
