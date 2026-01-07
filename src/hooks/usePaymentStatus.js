/**
 * React Hook for Payment Status Monitoring
 * Provides real-time payment status updates using the PaymentStatusClient
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { paymentStatusClient } from "@/lib/payment-status-client";

/**
 * Custom hook for monitoring payment status in real-time
 * @param {string} paymentIntentId - Payment intent ID to monitor
 * @returns {Object} Hook state and methods
 */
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
      return clientRef.current.processRefund(
        paymentIntentId,
        amount,
        reason,
        bookingId
      );
    },
    [paymentIntentId]
  );

  const getRefundInfo = useCallback(async () => {
    return clientRef.current.getRefundInfo(paymentIntentId);
  }, [paymentIntentId]);

  const getCurrentStatus = useCallback(async () => {
    try {
      setLoading(true);
      const statusData = await clientRef.current.getPaymentStatus(
        paymentIntentId
      );
      setStatus({
        type: "current",
        status: statusData.payment.status,
        paymentId: statusData.payment._id,
        bookingId: statusData.booking?._id,
        timestamp: new Date().toISOString(),
      });
      setLoading(false);
      return statusData;
    } catch (err) {
      setError(err);
      setLoading(false);
      throw err;
    }
  }, [paymentIntentId]);

  // Cleanup on unmount
  useEffect(() => {
    const client = clientRef.current;
    return () => {
      client.stopAllMonitoring();
    };
  }, []);

  return {
    status,
    loading,
    error,
    startMonitoring,
    stopMonitoring,
    processRefund,
    getRefundInfo,
    getCurrentStatus,
  };
}

/**
 * Hook for managing payment refunds
 * @param {string} paymentIntentId - Payment intent ID
 * @returns {Object} Refund management state and methods
 */
export function usePaymentRefund(paymentIntentId) {
  const [refundInfo, setRefundInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadRefundInfo = useCallback(async () => {
    if (!paymentIntentId) return;

    try {
      setLoading(true);
      setError(null);
      const info = await paymentStatusClient.getRefundInfo(paymentIntentId);
      setRefundInfo(info);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [paymentIntentId]);

  const processRefund = useCallback(
    async (amount, reason, bookingId) => {
      try {
        setLoading(true);
        setError(null);
        const result = await paymentStatusClient.processRefund(
          paymentIntentId,
          amount,
          reason,
          bookingId
        );
        // Reload refund info after processing
        await loadRefundInfo();
        return result;
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [paymentIntentId, loadRefundInfo]
  );

  // Load refund info on mount
  useEffect(() => {
    loadRefundInfo();
  }, [loadRefundInfo]);

  return {
    refundInfo,
    loading,
    error,
    processRefund,
    loadRefundInfo,
  };
}
