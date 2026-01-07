"use client";
import { motion } from "framer-motion";
import { CreditCard, Smartphone, Building2, Wallet } from "lucide-react";

const paymentMethods = [
  {
    id: "card",
    name: "Credit/Debit Card",
    icon: CreditCard,
    description: "Visa, Mastercard, American Express",
    enabled: true,
  },
  {
    id: "digital_wallet",
    name: "Digital Wallet",
    icon: Smartphone,
    description: "Apple Pay, Google Pay",
    enabled: false, // Will be enabled in future updates
  },
  {
    id: "bank_transfer",
    name: "Bank Transfer",
    icon: Building2,
    description: "Direct bank account transfer",
    enabled: false, // Will be enabled in future updates
  },
  {
    id: "mobile_banking",
    name: "Mobile Banking",
    icon: Wallet,
    description: "bKash, Nagad, Rocket",
    enabled: false, // Will be enabled in future updates
  },
];

export default function PaymentMethodSelector({
  selectedMethod,
  onMethodChange,
  className = "",
}) {
  return (
    <div className={`space-y-3 ${className}`}>
      <h4 className="text-sm font-medium text-gray-700 mb-3">
        Select Payment Method
      </h4>

      {paymentMethods.map((method) => (
        <motion.div
          key={method.id}
          className={`relative border rounded-lg p-4 transition-all duration-200 ${
            !method.enabled
              ? "border-gray-100 bg-gray-50 cursor-not-allowed opacity-60"
              : selectedMethod === method.id
              ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200 cursor-pointer"
              : "border-gray-200 hover:border-gray-300 cursor-pointer"
          }`}
          onClick={() => method.enabled && onMethodChange(method.id)}
          whileHover={method.enabled ? { scale: 1.02 } : {}}
          whileTap={method.enabled ? { scale: 0.98 } : {}}
        >
          <div className="flex items-center">
            {/* Radio button */}
            <div
              className={`w-4 h-4 rounded-full border-2 mr-3 ${
                selectedMethod === method.id && method.enabled
                  ? "border-blue-500 bg-blue-500"
                  : method.enabled
                  ? "border-gray-300"
                  : "border-gray-200"
              }`}
            >
              {selectedMethod === method.id && method.enabled && (
                <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
              )}
            </div>

            {/* Method icon */}
            <method.icon
              className={`w-5 h-5 mr-3 ${
                method.enabled ? "text-gray-600" : "text-gray-400"
              }`}
            />

            {/* Method details */}
            <div className="flex-1">
              <div
                className={`font-medium ${
                  method.enabled ? "text-gray-900" : "text-gray-500"
                }`}
              >
                {method.name}
              </div>
              <div
                className={`text-sm ${
                  method.enabled ? "text-gray-500" : "text-gray-400"
                }`}
              >
                {method.description}
              </div>
            </div>

            {/* Coming soon badge */}
            {!method.enabled && (
              <div className="ml-auto">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  Coming Soon
                </span>
              </div>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
