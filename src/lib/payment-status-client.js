/**
 * Client-side Payment Status Monitoring
 * Provides real-time payment status updates using Server-Sent Events
 */

export class PaymentStatusClient {
  constructor() {
    this.eventSources = new Map();
    this.statusCallbacks = new Map();
  }

  /**
   * Start monitoring payment status
   * @param {string} paymentIntentId - Payment intent ID to monitor
   * @param {Function} onStatusUpdate - Callback for status updates
   * @param {Function} onError - Callback for errors (optional)
   */
  startMonitoring(paymentIntentId, onStatusUpdate, onError = null) {
    // Close existing connection if any
    this.stopMonitoring(paymentIntentId);

    try {
      // Create Server-Sent Events connection
      const eventSource = new EventSource(
        `/api/payments/status/stream?payment_intent_id=${paymentIntentId}`
      );

      // Store event source and callback
      this.eventSources.set(paymentIntentId, eventSource);
      this.statusCallbacks.set(paymentIntentId, onStatusUpdate);

      // Handle messages
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case "initial":
              console.log("Payment status monitoring started:", data);
              onStatusUpdate({
                type: "initial",
                status: data.status,
                paymentId: data.paymentId,
                timestamp: data.timestamp,
              });
              break;

            case "status_update":
              console.log("Payment status update:", data);
              onStatusUpdate({
                type: "status_update",
                oldStatus: data.oldStatus,
                newStatus: data.newStatus,
                paymentId: data.paymentId,
                bookingId: data.bookingId,
                timestamp: data.timestamp,
                ...data,
              });
              break;

            case "heartbeat":
              // Keep connection alive
              console.log("Payment status heartbeat:", data.timestamp);
              break;

            default:
              console.log("Unknown payment status event:", data);
          }
        } catch (error) {
          console.error("Error parsing payment status event:", error);
          if (onError) onError(error);
        }
      };

      // Handle errors
      eventSource.onerror = (error) => {
        console.error("Payment status monitoring error:", error);
        if (onError) onError(error);

        // Attempt to reconnect after a delay
        setTimeout(() => {
          if (this.eventSources.has(paymentIntentId)) {
            console.log("Attempting to reconnect payment status monitoring...");
            this.startMonitoring(paymentIntentId, onStatusUpdate, onError);
          }
        }, 5000);
      };

      // Handle connection open
      eventSource.onopen = () => {
        console.log("Payment status monitoring connected:", paymentIntentId);
      };

      return eventSource;
    } catch (error) {
      console.error("Error starting payment status monitoring:", error);
      if (onError) onError(error);
      throw error;
    }
  }

  /**
   * Stop monitoring payment status
   * @param {string} paymentIntentId - Payment intent ID to stop monitoring
   */
  stopMonitoring(paymentIntentId) {
    const eventSource = this.eventSources.get(paymentIntentId);
    if (eventSource) {
      eventSource.close();
      this.eventSources.delete(paymentIntentId);
      this.statusCallbacks.delete(paymentIntentId);
      console.log("Payment status monitoring stopped:", paymentIntentId);
    }
  }

  /**
   * Stop all monitoring
   */
  stopAllMonitoring() {
    for (const [paymentIntentId] of this.eventSources) {
      this.stopMonitoring(paymentIntentId);
    }
  }

  /**
   * Get current payment status (one-time request)
   * @param {string} paymentIntentId - Payment intent ID
   */
  async getPaymentStatus(paymentIntentId) {
    try {
      const response = await fetch(
        `/api/payments/status?payment_intent_id=${paymentIntentId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error("Error getting payment status:", error);
      throw error;
    }
  }

  /**
   * Process refund for a payment
   * @param {string} paymentIntentId - Payment intent ID
   * @param {number} amount - Refund amount (optional)
   * @param {string} reason - Refund reason (optional)
   * @param {string} bookingId - Associated booking ID (optional)
   */
  async processRefund(
    paymentIntentId,
    amount = null,
    reason = null,
    bookingId = null
  ) {
    try {
      const response = await fetch("/api/payments/refund", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentIntentId,
          amount,
          reason,
          bookingId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error("Error processing refund:", error);
      throw error;
    }
  }

  /**
   * Get refund information for a payment
   * @param {string} paymentIntentId - Payment intent ID
   */
  async getRefundInfo(paymentIntentId) {
    try {
      const response = await fetch(
        `/api/payments/refund?payment_intent_id=${paymentIntentId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error("Error getting refund info:", error);
      throw error;
    }
  }

  /**
   * Check if browser supports Server-Sent Events
   */
  static isSupported() {
    return typeof EventSource !== "undefined";
  }

  /**
   * Create a payment status hook for React components
   * This should be implemented in a separate React component file
   */
  static createPaymentStatusHook() {
    // This is a factory function that returns a hook
    // The actual hook implementation should be in a separate file
    console.warn(
      "usePaymentStatus hook should be implemented in a React component file"
    );
    return null;
  }
}

// Create singleton instance for global use
export const paymentStatusClient = new PaymentStatusClient();

// Note: The React hook should be implemented in a separate file like this:
/*
// In a separate file: hooks/usePaymentStatus.js
import { useState, useEffect, useCallback, useRef } from 'react';
import { paymentStatusClient } from '@/lib/payment-status-client';

export function usePaymentStatus(paymentIntentId) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const clientRef = useRef(paymentStatusClient);

  const startMonitoring = useCallback(() => {
    if (!paymentIntentId) return;

    setLoading(true);
    setError(null);

    clientRef.current.startMonitoring(
      paymentIntentId,
      (statusUpdate) => {
        setStatus(statusUpdate);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
  }, [paymentIntentId]);

  const stopMonitoring = useCallback(() => {
    if (paymentIntentId) {
      clientRef.current.stopMonitoring(paymentIntentId);
    }
  }, [paymentIntentId]);

  const processRefund = useCallback(
    async (amount, reason, bookingId) => {
      return clientRef.current.processRefund(paymentIntentId, amount, reason, bookingId);
    },
    [paymentIntentId]
  );

  useEffect(() => {
    return () => {
      clientRef.current.stopAllMonitoring();
    };
  }, []);

  return {
    status,
    loading,
    error,
    startMonitoring,
    stopMonitoring,
    processRefund,
  };
}
*/
