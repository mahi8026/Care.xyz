/**
 * Refund Processing System
 * Handles automated refund processing, partial refund calculations, and refund status tracking
 */

import { Payment } from "./models/Payment.js";
import { Booking } from "./models/Booking.js";
import { User } from "./models/User.js";
import { stripe } from "./stripe.js";
import { PaymentTransactionLogger } from "./payment-transaction-logger.js";
import EmailNotifications from "./email-notifications.js";

export class RefundProcessor {
  constructor() {
    this.stripe = stripe;
    this.cancellationPolicy = {
      fullRefundHours: 24, // Full refund if cancelled 24+ hours before
      partialRefundHours: 2, // Partial refund if cancelled 2+ hours before
      partialRefundPercentage: 0.5, // 50% refund for partial refunds
      processingFeePercentage: 0.029, // 2.9% processing fee (Stripe standard)
      minimumRefundAmount: 1.0, // Minimum refund amount in dollars
    };
  }

  /**
   * Process automatic refund for booking cancellation
   * @param {string} bookingId - Booking ID to refund
   * @param {string} reason - Cancellation reason
   * @param {Object} options - Additional options
   */
  async processBookingCancellationRefund(
    bookingId,
    reason = "cancelled_by_customer",
    options = {}
  ) {
    try {
      // Fetch booking details
      const booking = await Booking.findById(bookingId);
      if (!booking) {
        throw new Error("Booking not found");
      }

      // Check if booking is eligible for refund
      if (!booking.isRefundable()) {
        throw new Error("Booking is not eligible for refund");
      }

      // Find associated payment
      const payment = await Payment.findByStripePaymentIntentId(
        booking.paymentIntentId
      );
      if (!payment) {
        throw new Error("Payment not found for booking");
      }

      // Calculate refund amount based on cancellation policy
      const refundCalculation = this.calculateRefundAmount(
        booking,
        options.customPolicy
      );

      if (refundCalculation.refundAmount <= 0) {
        // No refund due - update booking status only
        await booking.update({
          status: "canceled",
          canceledAt: new Date(),
          refundedAmount: 0,
          paymentStatus: "no_refund_due",
        });

        // Log no refund scenario
        await PaymentTransactionLogger.logTransaction({
          type: "cancellation_no_refund",
          bookingId: booking._id.toString(),
          paymentId: payment._id.toString(),
          reason,
          refundAmount: 0,
          refundReason: refundCalculation.reason,
        });

        return {
          success: true,
          refundAmount: 0,
          reason: refundCalculation.reason,
          booking: booking.toSecureObject(),
        };
      }

      // Process the refund
      const refundResult = await this.processRefund(
        payment.stripePaymentIntentId,
        refundCalculation.refundAmount,
        reason,
        {
          bookingId: booking._id.toString(),
          refundType: refundCalculation.type,
          hoursUntilService: refundCalculation.hoursUntilService,
          originalAmount: payment.amount,
        }
      );

      // Update booking status
      await booking.update({
        status: "canceled",
        canceledAt: new Date(),
        refundedAmount: refundCalculation.refundAmount,
        paymentStatus:
          refundCalculation.refundAmount >= payment.amount
            ? "refunded"
            : "partially_refunded",
      });

      // Send cancellation and refund notification
      const user = await User.findById(booking.userId);
      if (user) {
        await this.sendCancellationRefundNotification(
          booking,
          payment,
          user,
          refundResult
        );
      }

      return {
        success: true,
        refund: refundResult.refund,
        refundAmount: refundCalculation.refundAmount,
        refundType: refundCalculation.type,
        reason: refundCalculation.reason,
        booking: booking.toSecureObject(),
        payment: payment.toSecureObject(),
      };
    } catch (error) {
      console.error("Error processing booking cancellation refund:", error);

      // Log refund failure
      await PaymentTransactionLogger.logTransaction({
        type: "cancellation_refund_failed",
        bookingId,
        error: error.message,
        reason,
      });

      throw error;
    }
  }

  /**
   * Calculate refund amount based on cancellation timing and policy
   * @param {Object} booking - Booking object
   * @param {Object} customPolicy - Custom cancellation policy (optional)
   */
  calculateRefundAmount(booking, customPolicy = null) {
    const policy = customPolicy || this.cancellationPolicy;

    if (!booking.scheduledDate || !booking.paidAmount) {
      return {
        refundAmount: 0,
        type: "no_refund",
        reason: "Invalid booking data or no payment made",
        hoursUntilService: 0,
      };
    }

    const now = new Date();
    const scheduledDate = new Date(booking.scheduledDate);
    const hoursUntilService = (scheduledDate - now) / (1000 * 60 * 60);

    let refundAmount = 0;
    let refundType = "no_refund";
    let reason = "";

    if (hoursUntilService < 0) {
      // Service has already started or passed
      reason = "Service has already started or passed";
    } else if (hoursUntilService >= policy.fullRefundHours) {
      // Full refund (minus processing fees if applicable)
      refundAmount = booking.paidAmount;
      if (policy.processingFeePercentage > 0) {
        const processingFee =
          booking.paidAmount * policy.processingFeePercentage;
        refundAmount = Math.max(
          booking.paidAmount - processingFee,
          policy.minimumRefundAmount
        );
      }
      refundType = "full_refund";
      reason = `Cancelled ${hoursUntilService.toFixed(1)} hours before service`;
    } else if (hoursUntilService >= policy.partialRefundHours) {
      // Partial refund
      refundAmount = booking.paidAmount * policy.partialRefundPercentage;
      refundType = "partial_refund";
      reason = `Cancelled ${hoursUntilService.toFixed(
        1
      )} hours before service (${
        policy.partialRefundPercentage * 100
      }% refund)`;
    } else {
      // No refund
      reason = `Cancelled too close to service time (${hoursUntilService.toFixed(
        1
      )} hours before)`;
    }

    // Ensure minimum refund amount
    if (refundAmount > 0 && refundAmount < policy.minimumRefundAmount) {
      refundAmount = 0;
      refundType = "no_refund";
      reason += " - Below minimum refund amount";
    }

    return {
      refundAmount: Math.round(refundAmount * 100) / 100, // Round to 2 decimal places
      type: refundType,
      reason,
      hoursUntilService: Math.round(hoursUntilService * 10) / 10,
      policy: {
        fullRefundHours: policy.fullRefundHours,
        partialRefundHours: policy.partialRefundHours,
        partialRefundPercentage: policy.partialRefundPercentage,
      },
    };
  }

  /**
   * Process refund through Stripe
   * @param {string} paymentIntentId - Stripe payment intent ID
   * @param {number} amount - Refund amount
   * @param {string} reason - Refund reason
   * @param {Object} metadata - Additional metadata
   */
  async processRefund(
    paymentIntentId,
    amount,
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

      // Validate refund amount
      const totalRefunded =
        payment.refunds?.reduce((sum, r) => sum + r.amount, 0) || 0;
      const availableForRefund = payment.amount - totalRefunded;

      if (amount > availableForRefund) {
        throw new Error(
          `Refund amount (${amount}) exceeds available amount (${availableForRefund})`
        );
      }

      // Create refund in Stripe
      const refund = await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: Math.round(amount * 100), // Convert to cents
        reason,
        metadata: {
          ...metadata,
          processedBy: "refund_processor",
          processedAt: new Date().toISOString(),
        },
      });

      // Add refund to payment record
      await payment.addRefund({
        id: refund.id,
        amount: amount,
        currency: payment.currency,
        reason,
        status: refund.status,
        metadata,
      });

      // Update payment status
      const newTotalRefunded = totalRefunded + amount;
      const newStatus =
        newTotalRefunded >= payment.amount ? "refunded" : "partially_refunded";
      await payment.update({ status: newStatus });

      // Log successful refund
      await PaymentTransactionLogger.logTransaction({
        type: "refund_processed",
        paymentIntentId,
        paymentId: payment._id.toString(),
        refundId: refund.id,
        refundAmount: amount,
        reason,
        totalRefunded: newTotalRefunded,
        ...metadata,
      });

      return {
        success: true,
        refund: {
          id: refund.id,
          amount: amount,
          currency: payment.currency,
          status: refund.status,
          reason,
          createdAt: new Date(),
        },
        payment: payment.toSecureObject(),
        totalRefunded: newTotalRefunded,
      };
    } catch (error) {
      console.error("Error processing refund:", error);

      // Log refund failure
      await PaymentTransactionLogger.logTransaction({
        type: "refund_processing_failed",
        paymentIntentId,
        error: error.message,
        attemptedAmount: amount,
        reason,
        ...metadata,
      });

      throw error;
    }
  }

  /**
   * Process manual refund (admin initiated)
   * @param {string} paymentId - Payment ID
   * @param {number} amount - Refund amount
   * @param {string} reason - Refund reason
   * @param {string} adminUserId - Admin user ID
   * @param {Object} notes - Admin notes
   */
  async processManualRefund(
    paymentId,
    amount,
    reason,
    adminUserId,
    notes = {}
  ) {
    try {
      const payment = await Payment.findById(paymentId);
      if (!payment) {
        throw new Error("Payment not found");
      }

      // Process the refund
      const refundResult = await this.processRefund(
        payment.stripePaymentIntentId,
        amount,
        reason,
        {
          manualRefund: true,
          adminUserId,
          adminNotes: notes.adminNotes || "",
          refundCategory: notes.category || "manual_admin_refund",
        }
      );

      // Update associated booking if exists
      if (payment.bookingId) {
        const booking = await Booking.findById(payment.bookingId);
        if (booking) {
          const totalRefunded = (booking.refundedAmount || 0) + amount;
          await booking.update({
            refundedAmount: totalRefunded,
            paymentStatus:
              totalRefunded >= payment.amount
                ? "refunded"
                : "partially_refunded",
          });

          // Send notification to customer
          const user = await User.findById(booking.userId);
          if (user) {
            await this.sendManualRefundNotification(
              booking,
              payment,
              user,
              refundResult,
              notes
            );
          }
        }
      }

      // Log manual refund
      await PaymentTransactionLogger.logTransaction({
        type: "manual_refund_processed",
        paymentId: payment._id.toString(),
        refundId: refundResult.refund.id,
        refundAmount: amount,
        reason,
        adminUserId,
        adminNotes: notes.adminNotes || "",
      });

      return refundResult;
    } catch (error) {
      console.error("Error processing manual refund:", error);

      // Log manual refund failure
      await PaymentTransactionLogger.logTransaction({
        type: "manual_refund_failed",
        paymentId,
        error: error.message,
        attemptedAmount: amount,
        reason,
        adminUserId,
      });

      throw error;
    }
  }

  /**
   * Get refund status and tracking information
   * @param {string} refundId - Stripe refund ID
   */
  async getRefundStatus(refundId) {
    try {
      const refund = await this.stripe.refunds.retrieve(refundId);

      return {
        success: true,
        refund: {
          id: refund.id,
          amount: refund.amount / 100, // Convert from cents
          currency: refund.currency,
          status: refund.status,
          reason: refund.reason,
          createdAt: new Date(refund.created * 1000),
          metadata: refund.metadata,
        },
      };
    } catch (error) {
      console.error("Error getting refund status:", error);
      throw error;
    }
  }

  /**
   * Send cancellation and refund notification email
   */
  async sendCancellationRefundNotification(
    booking,
    payment,
    user,
    refundResult
  ) {
    try {
      const emailData = {
        type: "cancellation_refund_notification",
        recipient: user.email,
        subject: `Booking Cancelled - ${booking.serviceName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #2563eb; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Care.xyz</h1>
            </div>
            
            <div style="background-color: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
              <h2 style="color: #1f2937; margin-bottom: 20px;">Booking Cancelled</h2>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                Hello ${user.name || "Valued Customer"},
              </p>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                Your booking has been cancelled successfully. Here are the details:
              </p>
              
              <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: #1f2937; margin-top: 0;">Booking Details</h3>
                <p><strong>Service:</strong> ${booking.serviceName}</p>
                <p><strong>Scheduled Date:</strong> ${new Date(
                  booking.scheduledDate
                ).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}</p>
                <p><strong>Duration:</strong> ${booking.duration} hours</p>
                <p><strong>Original Amount:</strong> $${payment.amount.toFixed(
                  2
                )}</p>
                <p><strong>Booking ID:</strong> #${booking._id.slice(-8)}</p>
              </div>
              
              ${
                refundResult.refundAmount > 0
                  ? `
                <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="color: #059669; margin-top: 0;">Refund Information</h3>
                  <p><strong>Refund Amount:</strong> $${refundResult.refundAmount.toFixed(
                    2
                  )}</p>
                  <p><strong>Refund Type:</strong> ${refundResult.refundType
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}</p>
                  <p><strong>Processing Time:</strong> 3-5 business days</p>
                  <p><strong>Refund ID:</strong> ${refundResult.refund.id}</p>
                </div>
                
                <p style="color: #4b5563; margin-bottom: 20px;">
                  Your refund will appear on your original payment method within 3-5 business days.
                </p>
              `
                  : `
                <div style="background-color: #fef3c7; border: 1px solid #f59e0b; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="color: #92400e; margin-top: 0;">No Refund Due</h3>
                  <p style="color: #92400e;">${refundResult.reason}</p>
                </div>
              `
              }
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                We're sorry to see you cancel your booking. If you have any questions or would like to reschedule, please don't hesitate to contact us.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings" 
                   style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin-right: 10px;">
                  View My Bookings
                </a>
                <a href="${process.env.NEXT_PUBLIC_BASE_URL}/" 
                   style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                  Book Again
                </a>
              </div>
            </div>
            
            <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; color: #6b7280; font-size: 14px;">
              <p style="margin: 0;">© 2024 Care.xyz. All rights reserved.</p>
              <p style="margin: 5px 0 0 0;">Need help? Contact us at support@care.xyz</p>
            </div>
          </div>
        `,
        priority: "high",
        userId: user._id,
        bookingId: booking._id,
      };

      // Queue email for sending
      const EmailQueue = (await import("./models/EmailQueue.js")).default;
      await EmailQueue.addToQueue(emailData);

      console.log(`Cancellation refund notification queued for ${user.email}`);
    } catch (error) {
      console.error("Error sending cancellation refund notification:", error);
    }
  }

  /**
   * Send manual refund notification email
   */
  async sendManualRefundNotification(
    booking,
    payment,
    user,
    refundResult,
    notes
  ) {
    try {
      const emailData = {
        type: "manual_refund_notification",
        recipient: user.email,
        subject: `Refund Processed - ${booking?.serviceName || "Care Service"}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #059669; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Refund Processed</h1>
            </div>
            
            <div style="background-color: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
              <h2 style="color: #1f2937; margin-bottom: 20px;">Refund Notification</h2>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                Hello ${user.name || "Valued Customer"},
              </p>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                A refund has been processed for your payment. Here are the details:
              </p>
              
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: #059669; margin-top: 0;">Refund Details</h3>
                <p><strong>Refund Amount:</strong> $${refundResult.refund.amount.toFixed(
                  2
                )}</p>
                <p><strong>Original Payment:</strong> $${payment.amount.toFixed(
                  2
                )}</p>
                <p><strong>Refund ID:</strong> ${refundResult.refund.id}</p>
                <p><strong>Processing Time:</strong> 3-5 business days</p>
                ${
                  booking
                    ? `<p><strong>Service:</strong> ${booking.serviceName}</p>`
                    : ""
                }
                ${
                  notes.adminNotes
                    ? `<p><strong>Notes:</strong> ${notes.adminNotes}</p>`
                    : ""
                }
              </div>
              
              <p style="color: #4b5563; margin-bottom: 20px;">
                The refund will appear on your original payment method within 3-5 business days.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_BASE_URL}/payment-history/${
          payment._id
        }" 
                   style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                  View Payment Details
                </a>
              </div>
            </div>
            
            <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; color: #6b7280; font-size: 14px;">
              <p style="margin: 0;">© 2024 Care.xyz. All rights reserved.</p>
              <p style="margin: 5px 0 0 0;">Need help? Contact us at support@care.xyz</p>
            </div>
          </div>
        `,
        priority: "high",
        userId: user._id,
        paymentId: payment._id,
      };

      // Queue email for sending
      const EmailQueue = (await import("./models/EmailQueue.js")).default;
      await EmailQueue.addToQueue(emailData);

      console.log(`Manual refund notification queued for ${user.email}`);
    } catch (error) {
      console.error("Error sending manual refund notification:", error);
    }
  }

  /**
   * Get cancellation policy information
   */
  getCancellationPolicy() {
    return {
      ...this.cancellationPolicy,
      description: {
        fullRefund: `Full refund (minus processing fees) if cancelled ${this.cancellationPolicy.fullRefundHours}+ hours before service`,
        partialRefund: `${
          this.cancellationPolicy.partialRefundPercentage * 100
        }% refund if cancelled ${
          this.cancellationPolicy.partialRefundHours
        }+ hours before service`,
        noRefund: `No refund if cancelled less than ${this.cancellationPolicy.partialRefundHours} hours before service`,
        processingFee: `${
          this.cancellationPolicy.processingFeePercentage * 100
        }% processing fee may apply`,
      },
    };
  }
}

// Export singleton instance
export const refundProcessor = new RefundProcessor();
