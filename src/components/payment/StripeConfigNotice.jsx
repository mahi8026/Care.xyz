"use client";
import { motion } from "framer-motion";
import StripeTestStatus from "./StripeTestStatus";
import { AlertTriangle, ExternalLink, Copy, Check } from "lucide-react";
import { useState } from "react";

export default function StripeConfigNotice() {
  const [copied, setCopied] = useState(false);

  const envTemplate = `# Add these to your .env file (required)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_actual_secret_key_here

# Optional - only needed if you set up webhooks
# STRIPE_WEBHOOK_SECRET=whsec_your_actual_webhook_secret_here`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(envTemplate);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Configuration Status */}
      <StripeTestStatus />

      {/* Configuration Instructions */}
      <motion.div
        className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-start">
          <AlertTriangle className="w-6 h-6 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-yellow-800 mb-2">
              Stripe Configuration Required
            </h3>
            <p className="text-yellow-700 mb-4">
              To test payments, you need to configure Stripe with your test API
              keys.
            </p>

            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-yellow-800 mb-2">
                  Step 1: Get your Stripe test keys
                </h4>
                <a
                  href="https://dashboard.stripe.com/test/apikeys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-blue-600 hover:text-blue-700 text-sm"
                >
                  <ExternalLink className="w-4 h-4 mr-1" />
                  Get keys from Stripe Dashboard
                </a>
              </div>

              <div>
                <h4 className="font-medium text-yellow-800 mb-2">
                  Step 2: Update your environment variables
                </h4>
                <div className="relative">
                  <pre className="bg-gray-800 text-gray-100 p-4 rounded text-sm overflow-x-auto">
                    {envTemplate}
                  </pre>
                  <button
                    onClick={handleCopy}
                    className="absolute top-2 right-2 p-2 bg-gray-700 hover:bg-gray-600 rounded text-gray-300 hover:text-white transition-colors"
                    title="Copy to clipboard"
                  >
                    {copied ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-yellow-800 mb-2">
                  Step 3: Restart your development server
                </h4>
                <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                  npm run dev
                </code>
              </div>
            </div>

            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Use Stripe test keys (starting with
                pk_test_ and sk_test_) for development. The webhook secret is
                optional and only needed if you plan to handle Stripe webhook
                events. Never use live keys in development!
              </p>
            </div>

            <div className="mt-4">
              <h4 className="font-medium text-yellow-800 mb-2">
                Test Card Numbers
              </h4>
              <div className="text-sm text-yellow-700 space-y-1">
                <div>
                  • <code>4242 4242 4242 4242</code> - Visa (succeeds)
                </div>
                <div>
                  • <code>4000 0000 0000 0002</code> - Visa (declined)
                </div>
                <div>
                  • <code>4000 0000 0000 9995</code> - Visa (insufficient funds)
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
