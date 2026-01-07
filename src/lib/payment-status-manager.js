/**
 * Payment Status Management System
 * Handles real-time payment status updates, booking confirmations, and dispute management
 */

import { Booking } from "./models/Booking.js";
import { Payment } from "./models/Payment.js";
import { User } from "./models/User.js";
import { stripe } from "./stripe.js";
import { PaymentTransactionLogger } from "./payment-transaction-logger.js";
import EmailNotifications from "./email-notifications.js";
import BookingConfirmationService from "./booking-confirmation-service.js";

export class PaymentStatusManager {
  constructor() {
    this.stripe = stripe;
    this.statusUpdateCallbacks = new Map();
  }

  /**
   * Register callback for real-time status updates
   * @param {string} paymentIntentId - Payment intent ID
   * @param {Function} callback - Callback function to execute on status change
   */
  registerStatusCallback(paymentIntentId, callback) {
    if (!this.statusUpdateCallbacks.has(paymentIntentId)) {
      this.statusUpdateCallbacks.set(paymentIntentId, []);
    }
    this.statusUpdateCallbacks.get(paymentIntentId).push(callback);
  }

  /**
   * Unregister status callback
   * @param {string} paymentIntentId - Payment intent ID
   * @param {Function} callback - Callback function to remove
   */
  unregisterStatusCallback(paymentIntentId, callback) {
    const callbacks = this.statusUpdateCallbacks.get(paymentIntentId);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
      if (callbacks.length === 0) {
        this.statusUpdateCallbacks.delete(paymentIntentId);
      }
    }
  }

  /**
   * Trigger status update callbacks
   * @param {string} paymentIntentId - Payment intent ID
   * @param {Object} statusData - Status update data
   */
  async triggerStatusCallbacks(paymentIntentId, statusData) {
    const callbacks = this.statusUpdateCallbacks.get(paymentIntentId);
    if (callbacks) {
      for (const callback of callbacks) {
        try {
          await callback(statusData);
        } catch (error) {
          console.error("Error executing status callback:", error);
        }
      }
    }
  }

  /**
   * Update payment status and trigger related actions
   * @param {string} paymentIntentId - Stripe payment intent ID
   * @param {string} newStatus - New payment status
   * @param {Object} additionalData - Additional data for the update
   */
  async updatePaymentStatus(paymentIntentId, newStatus, additionalData = {}) {
    try {
      // Find payment record
      const payment = await Payment.findByStripePaymentIntentId(
        paymentIntentId
      );
      if (!payment) {
        throw new Error(`Payment not found for intent: ${paymentIntentId}`);
      }

      const oldStatus = payment.status;

      // Update payment record
      await payment.update({
        status: newStatus,
        ...additionalData,
      });

      // Find associated booking
      let booking = null;
      if (payment.bookingId) {
        booking = await Booking.findById(payment.bookingId);
      }

      // Handle status-specific actions
      await this.handleStatusSpecificActions(
        payment,
        booking,
        oldStatus,
        newStatus,
        additionalData
      );

      // Trigger real-time callbacks
      await this.triggerStatusCallbacks(paymentIntentId, {
        paymentId: payment._id,
        bookingId: booking?._id,
        oldStatus,
        newStatus,
        timestamp: new Date(),
        ...additionalData,
      });

      // Log status change
      await PaymentTransactionLogger.logTransaction({
        type: "payment_status_updated",
        paymentIntentId,
        paymentId: payment._id.toString(),
        bookingId: booking?._id?.toString(),
        oldStatus,
        newStatus,
        additionalData,
      });

      return {
        success: true,
        payment: payment.toSecureObject(),
        booking: booking?.toSecureObject(),
        statusChange: { from: oldStatus, to: newStatus },
      };
    } catch (error) {
      console.error("Error updating payment status:", error);

      await PaymentTransactionLogger.logTransaction({
        type: "payment_status_update_failed",
        paymentIntentId,
        error: error.message,
        attemptedStatus: newStatus,
      });

      throw error;
    }
  }

  /**
   * Handle actions specific to payment status changes
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object (optional)
   * @param {string} oldStatus - Previous status
   * @param {string} newStatus - New status
   * @param {Object} additionalData - Additional data
   */
  async handleStatusSpecificActions(
    payment,
    booking,
    oldStatus,
    newStatus,
    additionalData
  ) {
    switch (newStatus) {
      case "succeeded":
        await this.handlePaymentSuccess(payment, booking, additionalData);
        break;

      case "failed":
        await this.handlePaymentFailure(payment, booking, additionalData);
        break;

      case "canceled":
        await this.handlePaymentCancellation(payment, booking, additionalData);
        break;

      case "requires_action":
        await this.handlePaymentRequiresAction(
          payment,
          booking,
          additionalData
        );
        break;

      case "disputed":
        await this.handlePaymentDispute(payment, booking, additionalData);
        break;

      default:
        console.log(`No specific handler for status: ${newStatus}`);
    }
  }

  /**
   * Handle successful payment
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} additionalData - Additional data
   */
  async handlePaymentSuccess(payment, booking, additionalData) {
    try {
      // Use booking confirmation service for automatic confirmation
      if (booking && booking.status === "pending") {
        await BookingConfirmationService.confirmBookingOnPayment(
          payment.stripePaymentIntentId,
          payment
        );
      } else {
        // Handle payment success without booking (e.g., standalone payments)
        await payment.update({
          status: "succeeded",
          ...additionalData,
        });

        // Log successful payment handling
        await PaymentTransactionLogger.logPaymentSucceeded({
          paymentIntentId: payment.stripePaymentIntentId,
          paymentId: payment._id.toString(),
          userId: payment.userId,
          amount: payment.amount,
          currency: payment.currency,
        });
      }

      console.log(
        `Payment success handled for: ${payment.stripePaymentIntentId}`
      );
    } catch (error) {
      console.error("Error handling payment success:", error);

      // Handle confirmation failure
      await BookingConfirmationService.handleConfirmationFailure(
        payment.stripePaymentIntentId,
        error.message
      );

      throw error;
    }
  }

  /**
   * Handle failed payment
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} additionalData - Additional data
   */
  async handlePaymentFailure(payment, booking, additionalData) {
    try {
      // Update booking status to payment_failed if it exists
      if (booking) {
        await booking.updatePaymentStatus("failed", {
          status: "payment_failed",
        });

        // Get user information for notifications
        const user = await User.findById(booking.userId);
        if (user) {
          // Send payment failure notification
          await this.sendPaymentFailureNotification(
            payment,
            booking,
            user,
            additionalData
          );
        }
      }

      // Log payment failure
      await PaymentTransactionLogger.logPaymentFailed({
        paymentIntentId: payment.stripePaymentIntentId,
        paymentId: payment._id.toString(),
        bookingId: booking?._id?.toString(),
        userId: payment.userId,
        error: additionalData.failureReason || "Payment failed",
        errorCode: additionalData.failureCode,
      });

      console.log(
        `Payment failure handled for: ${payment.stripePaymentIntentId}`
      );
    } catch (error) {
      console.error("Error handling payment failure:", error);
      throw error;
    }
  }

  /**
   * Handle payment cancellation
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} additionalData - Additional data
   */
  async handlePaymentCancellation(payment, booking, additionalData) {
    try {
      // Update booking status to canceled if it exists
      if (booking) {
        await booking.updatePaymentStatus("canceled", {
          status: "canceled",
          canceledAt: new Date(),
        });

        // Get user information for notifications
        const user = await User.findById(booking.userId);
        if (user) {
          // Send cancellation notification
          await EmailNotifications.sendStatusUpdate(
            booking,
            user,
            booking.status,
            "canceled"
          );
        }
      }

      // Log payment cancellation
      await PaymentTransactionLogger.logTransaction({
        type: "payment_canceled_handled",
        paymentIntentId: payment.stripePaymentIntentId,
        paymentId: payment._id.toString(),
        bookingId: booking?._id?.toString(),
        userId: payment.userId,
      });

      console.log(
        `Payment cancellation handled for: ${payment.stripePaymentIntentId}`
      );
    } catch (error) {
      console.error("Error handling payment cancellation:", error);
      throw error;
    }
  }

  /**
   * Handle payment requiring action (3D Secure, etc.)
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} additionalData - Additional data
   */
  async handlePaymentRequiresAction(payment, booking, additionalData) {
    try {
      // Update payment metadata with action requirements
      await payment.update({
        metadata: {
          ...payment.metadata,
          actionRequired: true,
          nextAction: additionalData.nextAction,
          actionRequiredAt: new Date(),
        },
      });

      // Log action requirement
      await PaymentTransactionLogger.logTransaction({
        type: "payment_requires_action_handled",
        paymentIntentId: payment.stripePaymentIntentId,
        paymentId: payment._id.toString(),
        bookingId: booking?._id?.toString(),
        userId: payment.userId,
        actionType: additionalData.nextAction,
      });

      console.log(
        `Payment requires action handled for: ${payment.stripePaymentIntentId}`
      );
    } catch (error) {
      console.error("Error handling payment requires action:", error);
      throw error;
    }
  }

  /**
   * Handle payment dispute
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} additionalData - Additional data
   */
  async handlePaymentDispute(payment, booking, additionalData) {
    try {
      // Update payment with dispute information
      await payment.update({
        status: "disputed",
        metadata: {
          ...payment.metadata,
          disputeId: additionalData.disputeId,
          disputeReason: additionalData.disputeReason,
          disputeStatus: additionalData.disputeStatus,
          disputeAmount: additionalData.disputeAmount,
          disputeCreatedAt: new Date(),
        },
      });

      // Update booking status if it exists
      if (booking) {
        await booking.update({
          status: "disputed",
          paymentStatus: "disputed",
        });
      }

      // Notify admin about dispute
      await this.notifyAdminOfDispute(payment, booking, additionalData);

      // Log dispute handling
      await PaymentTransactionLogger.logTransaction({
        type: "payment_dispute_handled",
        paymentIntentId: payment.stripePaymentIntentId,
        paymentId: payment._id.toString(),
        bookingId: booking?._id?.toString(),
        disputeId: additionalData.disputeId,
        disputeReason: additionalData.disputeReason,
      });

      console.log(
        `Payment dispute handled for: ${payment.stripePaymentIntentId}`
      );
    } catch (error) {
      console.error("Error handling payment dispute:", error);
      throw error;
    }
  }

  /**
   * Process refund for a payment
   * @param {string} paymentIntentId - Stripe payment intent ID
   * @param {number} amount - Refund amount (optional, defaults to full amount)
   * @param {string} reason - Refund reason
   * @param {Object} metadata - Additional metadata
   */
  async processRefund(
    paymentIntentId,
    amount = null,
    reason = "requested_by_customer",
    metadata = {}
  ) {
    try {
      // Find payment record
      const payment = await Payment.findByStripePaymentIntentId(
        paymentIntentId
      );
      if (!payment) {
        throw new Error(`Payment not found for intent: ${paymentIntentId}`);
      }

      // Validate payment can be refunded
      if (payment.status !== "succeeded") {
        throw new Error(
          `Payment cannot be refunded. Current status: ${payment.status}`
        );
      }

      // Calculate refund amount
      const refundAmount = amount || payment.amount;
      if (refundAmount > payment.amount) {
        throw new Error("Refund amount cannot exceed payment amount");
      }

      // Create refund in Stripe
      const refund = await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: Math.round(refundAmount * 100), // Convert to cents
        reason,
        metadata: {
          ...metadata,
          processedBy: "payment_status_manager",
          processedAt: new Date().toISOString(),
        },
      });

      // Add refund to payment record
      await payment.addRefund({
        id: refund.id,
        amount: refundAmount,
        currency: payment.currency,
        reason,
        status: refund.status,
      });

      // Update payment status if fully refunded
      const totalRefunded =
        payment.refunds.reduce((sum, r) => sum + r.amount, 0) + refundAmount;
      if (totalRefunded >= payment.amount) {
        await payment.update({ status: "refunded" });
      } else {
        await payment.update({ status: "partially_refunded" });
      }

      // Update associated booking
      const booking = payment.bookingId
        ? await Booking.findById(payment.bookingId)
        : null;
      if (booking) {
        await booking.update({
          refundedAmount: totalRefunded,
          paymentStatus:
            totalRefunded >= payment.amount ? "refunded" : "partially_refunded",
        });

        // Send refund notification
        const user = await User.findById(booking.userId);
        if (user) {
          await this.sendRefundNotification(payment, booking, user, refund);
        }
      }

      // Log refund processing
      await PaymentTransactionLogger.logTransaction({
        type: "refund_processed",
        paymentIntentId,
        paymentId: payment._id.toString(),
        bookingId: booking?._id?.toString(),
        refundId: refund.id,
        refundAmount,
        reason,
        totalRefunded,
      });

      return {
        success: true,
        refund: {
          id: refund.id,
          amount: refundAmount,
          currency: payment.currency,
          status: refund.status,
          reason,
        },
        payment: payment.toSecureObject(),
        booking: booking?.toSecureObject(),
      };
    } catch (error) {
      console.error("Error processing refund:", error);

      await PaymentTransactionLogger.logTransaction({
        type: "refund_processing_failed",
        paymentIntentId,
        error: error.message,
        attemptedAmount: amount,
        reason,
      });

      throw error;
    }
  }

  /**
   * Get real-time payment status
   * @param {string} paymentIntentId - Stripe payment intent ID
   */
  async getPaymentStatus(paymentIntentId) {
    try {
      // Get status from both local database and Stripe
      const [localPayment, stripePaymentIntent] = await Promise.all([
        Payment.findByStripePaymentIntentId(paymentIntentId),
        this.stripe.paymentIntents.retrieve(paymentIntentId),
      ]);

      if (!localPayment) {
        throw new Error(`Payment not found for intent: ${paymentIntentId}`);
      }

      // Check for status discrepancies
      const statusMatch = localPayment.status === stripePaymentIntent.status;
      if (!statusMatch) {
        console.warn(
          `Status mismatch for ${paymentIntentId}: local=${localPayment.status}, stripe=${stripePaymentIntent.status}`
        );

        // Update local status to match Stripe
        await this.updatePaymentStatus(
          paymentIntentId,
          stripePaymentIntent.status
        );
      }

      // Get associated booking
      const booking = localPayment.bookingId
        ? await Booking.findById(localPayment.bookingId)
        : null;

      return {
        success: true,
        payment: localPayment.toSecureObject(),
        booking: booking?.toSecureObject(),
        stripeStatus: stripePaymentIntent.status,
        statusMatch,
        lastUpdated: localPayment.updatedAt,
      };
    } catch (error) {
      console.error("Error getting payment status:", error);
      throw error;
    }
  }

  /**
   * Send payment failure notification
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {Object} failureData - Failure data
   */
  async sendPaymentFailureNotification(payment, booking, user, failureData) {
    try {
      const emailData = {
        type: "payment_failure",
        recipient: user.email,
        subject: `Payment Failed - ${booking.serviceName || "Care Service"}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Payment Failed</h2>
            <p>Hello ${user.name || "Valued Customer"},</p>
            <p>Unfortunately, your payment for the following booking could not be processed:</p>
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Service:</strong> ${
                booking.serviceName || "Care Service"
              }</p>
              <p><strong>Amount:</strong> $${payment.amount}</p>
              <p><strong>Booking ID:</strong> ${booking._id}</p>
              <p><strong>Reason:</strong> ${
                failureData.failureReason || "Payment declined"
              }</p>
            </div>
            <p>Please try again with a different payment method or contact your bank for assistance.</p>
            <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/booking/${
          booking._id
        }/payment" 
               style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
               Retry Payment
            </a></p>
            <p>If you continue to experience issues, please contact our support team.</p>
          </div>
        `,
        priority: "high",
        userId: user._id,
        bookingId: booking._id,
      };

      // Queue email for sending
      const EmailQueue = (await import("./models/EmailQueue.js")).default;
      await EmailQueue.addToQueue(emailData);

      console.log(`Payment failure notification queued for ${user.email}`);
    } catch (error) {
      console.error("Error sending payment failure notification:", error);
    }
  }

  /**
   * Send refund notification
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {Object} refund - Stripe refund object
   */
  async sendRefundNotification(payment, booking, user, refund) {
    try {
      const emailData = {
        type: "refund_notification",
        recipient: user.email,
        subject: `Refund Processed - ${booking.serviceName || "Care Service"}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #059669;">Refund Processed</h2>
            <p>Hello ${user.name || "Valued Customer"},</p>
            <p>Your refund has been processed successfully:</p>
            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Service:</strong> ${
                booking.serviceName || "Care Service"
              }</p>
              <p><strong>Refund Amount:</strong> $${refund.amount / 100}</p>
              <p><strong>Refund ID:</strong> ${refund.id}</p>
              <p><strong>Original Payment:</strong> $${payment.amount}</p>
              <p><strong>Processing Time:</strong> 3-5 business days</p>
            </div>
            <p>The refund will appear on your original payment method within 3-5 business days.</p>
            <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
          booking._id
        }" 
               style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
               View Booking Details
            </a></p>
            <p>If you have any questions, please contact our support team.</p>
          </div>
        `,
        priority: "normal",
        userId: user._id,
        bookingId: booking._id,
      };

      // Queue email for sending
      const EmailQueue = (await import("./models/EmailQueue.js")).default;
      await EmailQueue.addToQueue(emailData);

      console.log(`Refund notification queued for ${user.email}`);
    } catch (error) {
      console.error("Error sending refund notification:", error);
    }
  }

  /**
   * Notify admin of payment dispute
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} disputeData - Dispute data
   */
  async notifyAdminOfDispute(payment, booking, disputeData) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL || "admin@care.xyz";

      const emailData = {
        type: "admin_dispute_notification",
        recipient: adminEmail,
        subject: `Payment Dispute Alert - ${disputeData.disputeId}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Payment Dispute Alert</h2>
            <p>A payment dispute has been created:</p>
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Dispute ID:</strong> ${disputeData.disputeId}</p>
              <p><strong>Payment Intent:</strong> ${
                payment.stripePaymentIntentId
              }</p>
              <p><strong>Amount:</strong> $${
                disputeData.disputeAmount || payment.amount
              }</p>
              <p><strong>Reason:</strong> ${disputeData.disputeReason}</p>
              <p><strong>Status:</strong> ${disputeData.disputeStatus}</p>
              ${
                booking
                  ? `<p><strong>Booking ID:</strong> ${booking._id}</p>`
                  : ""
              }
              ${
                booking
                  ? `<p><strong>Service:</strong> ${booking.serviceName}</p>`
                  : ""
              }
            </div>
            <p>Please review this dispute in the Stripe dashboard and take appropriate action.</p>
            <p><a href="https://dashboard.stripe.com/disputes/${
              disputeData.disputeId
            }" 
               style="background-color: #dc2626; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
               View in Stripe Dashboard
            </a></p>
          </div>
        `,
        priority: "urgent",
      };

      // Queue email for sending
      const EmailQueue = (await import("./models/EmailQueue.js")).default;
      await EmailQueue.addToQueue(emailData);

      console.log(`Admin dispute notification queued for ${adminEmail}`);
    } catch (error) {
      console.error("Error sending admin dispute notification:", error);
    }
  }
}

// Export singleton instance
export const paymentStatusManager = new PaymentStatusManager();
