/**
 * Booking Confirmation Service
 * Handles automatic booking confirmation on successful payment
 */

import { Booking } from "./models/Booking.js";
import { User } from "./models/User.js";
import { Payment } from "./models/Payment.js";
import EmailNotifications from "./email-notifications.js";
import { PaymentTransactionLogger } from "./payment-transaction-logger.js";

export class BookingConfirmationService {
  /**
   * Automatically confirm booking on successful payment
   * @param {string} paymentIntentId - Stripe payment intent ID
   * @param {Object} paymentData - Payment data from webhook
   */
  static async confirmBookingOnPayment(paymentIntentId, paymentData) {
    try {
      // Find payment record
      const payment = await Payment.findByStripePaymentIntentId(
        paymentIntentId
      );
      if (!payment) {
        throw new Error(`Payment not found for intent: ${paymentIntentId}`);
      }

      // Find associated booking
      if (!payment.bookingId) {
        console.log(`No booking associated with payment: ${paymentIntentId}`);
        return { success: true, message: "No booking to confirm" };
      }

      const booking = await Booking.findById(payment.bookingId);
      if (!booking) {
        throw new Error(`Booking not found: ${payment.bookingId}`);
      }

      // Check if booking is already confirmed
      if (booking.status === "confirmed") {
        console.log(`Booking already confirmed: ${booking._id}`);
        return { success: true, message: "Booking already confirmed" };
      }

      // Update booking status to confirmed
      const oldStatus = booking.status;
      await booking.updatePaymentStatus("paid", {
        status: "confirmed",
        paidAmount: payment.amount,
        confirmedAt: new Date(),
        paymentIntentId: paymentIntentId,
      });

      // Get user information
      const user = await User.findById(booking.userId);
      if (!user) {
        throw new Error(`User not found: ${booking.userId}`);
      }

      // Send confirmation notifications
      await this.sendConfirmationNotifications(booking, user, payment);

      // Log booking confirmation
      await PaymentTransactionLogger.logTransaction({
        type: "booking_auto_confirmed",
        bookingId: booking._id.toString(),
        paymentIntentId,
        userId: user._id || user.id,
        oldStatus,
        newStatus: "confirmed",
        confirmedAt: new Date(),
      });

      console.log(
        `Booking auto-confirmed: ${booking._id} for payment: ${paymentIntentId}`
      );

      return {
        success: true,
        booking: booking.toSecureObject(),
        message: "Booking confirmed successfully",
      };
    } catch (error) {
      console.error("Error confirming booking on payment:", error);

      // Log confirmation failure
      await PaymentTransactionLogger.logTransaction({
        type: "booking_auto_confirmation_failed",
        paymentIntentId,
        error: error.message,
      });

      throw error;
    }
  }

  /**
   * Send confirmation notifications
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {Object} payment - Payment object
   */
  static async sendConfirmationNotifications(booking, user, payment) {
    try {
      const notifications = [];

      // Send booking confirmation email if not already sent
      if (!booking.confirmationEmailSent) {
        const bookingConfirmation =
          await EmailNotifications.sendBookingConfirmation(
            booking,
            user,
            false // Queue for processing
          );
        notifications.push({
          type: "booking_confirmation",
          result: bookingConfirmation,
        });

        // Mark as sent to avoid duplicates
        await booking.update({ confirmationEmailSent: true });
      }

      // Send payment confirmation email
      const paymentConfirmation =
        await EmailNotifications.sendPaymentConfirmation(
          payment,
          booking,
          user,
          false // Queue for processing
        );
      notifications.push({
        type: "payment_confirmation",
        result: paymentConfirmation,
      });

      // Send status update notification
      const statusUpdate = await EmailNotifications.sendStatusUpdate(
        booking,
        user,
        "pending",
        "confirmed",
        false // Queue for processing
      );
      notifications.push({ type: "status_update", result: statusUpdate });

      // Schedule booking reminder (24 hours before service)
      if (booking.scheduledDate) {
        const reminderTime = new Date(booking.scheduledDate);
        reminderTime.setHours(reminderTime.getHours() - 24);

        if (reminderTime > new Date()) {
          const reminder = await EmailNotifications.sendBookingReminder(
            booking,
            user,
            24
          );
          notifications.push({ type: "booking_reminder", result: reminder });
        }
      }

      console.log(
        `Confirmation notifications sent for booking: ${booking._id}`
      );
      return notifications;
    } catch (error) {
      console.error("Error sending confirmation notifications:", error);
      throw error;
    }
  }

  /**
   * Handle booking confirmation failure
   * @param {string} paymentIntentId - Stripe payment intent ID
   * @param {string} reason - Failure reason
   */
  static async handleConfirmationFailure(paymentIntentId, reason) {
    try {
      // Find payment and booking
      const payment = await Payment.findByStripePaymentIntentId(
        paymentIntentId
      );
      if (!payment || !payment.bookingId) {
        return;
      }

      const booking = await Booking.findById(payment.bookingId);
      if (!booking) {
        return;
      }

      // Update booking with failure information
      await booking.update({
        status: "confirmation_failed",
        confirmationFailureReason: reason,
        confirmationFailedAt: new Date(),
      });

      // Notify admin of confirmation failure
      await this.notifyAdminOfConfirmationFailure(booking, payment, reason);

      // Log failure
      await PaymentTransactionLogger.logTransaction({
        type: "booking_confirmation_failure_handled",
        bookingId: booking._id.toString(),
        paymentIntentId,
        reason,
      });

      console.log(`Booking confirmation failure handled: ${booking._id}`);
    } catch (error) {
      console.error("Error handling confirmation failure:", error);
    }
  }

  /**
   * Notify admin of booking confirmation failure
   * @param {Object} booking - Booking object
   * @param {Object} payment - Payment object
   * @param {string} reason - Failure reason
   */
  static async notifyAdminOfConfirmationFailure(booking, payment, reason) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL || "admin@care.xyz";

      const emailData = {
        type: "admin_confirmation_failure",
        recipient: adminEmail,
        subject: `Booking Confirmation Failure - ${booking._id}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Booking Confirmation Failure</h2>
            <p>A booking failed to confirm automatically after successful payment:</p>
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Booking ID:</strong> ${booking._id}</p>
              <p><strong>Payment Intent:</strong> ${payment.stripePaymentIntentId}</p>
              <p><strong>Service:</strong> ${booking.serviceName}</p>
              <p><strong>Amount:</strong> $${payment.amount}</p>
              <p><strong>User:</strong> ${booking.userEmail}</p>
              <p><strong>Failure Reason:</strong> ${reason}</p>
              <p><strong>Scheduled Date:</strong> ${booking.scheduledDate}</p>
            </div>
            <p>Please manually review and confirm this booking if appropriate.</p>
            <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/admin/bookings/${booking._id}" 
               style="background-color: #dc2626; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
               Review Booking
            </a></p>
          </div>
        `,
        priority: "urgent",
      };

      // Queue email for sending
      const EmailQueue = (await import("./models/EmailQueue.js")).default;
      await EmailQueue.addToQueue(emailData);

      console.log(
        `Admin confirmation failure notification queued for ${adminEmail}`
      );
    } catch (error) {
      console.error(
        "Error sending admin confirmation failure notification:",
        error
      );
    }
  }

  /**
   * Retry booking confirmation
   * @param {string} bookingId - Booking ID
   * @param {string} adminUserId - Admin user ID performing the retry
   */
  static async retryBookingConfirmation(bookingId, adminUserId) {
    try {
      const booking = await Booking.findById(bookingId);
      if (!booking) {
        throw new Error(`Booking not found: ${bookingId}`);
      }

      // Find associated payment
      const payment = await Payment.findByStripePaymentIntentId(
        booking.paymentIntentId
      );
      if (!payment) {
        throw new Error(`Payment not found for booking: ${bookingId}`);
      }

      // Verify payment is successful
      if (payment.status !== "succeeded") {
        throw new Error(`Payment not successful. Status: ${payment.status}`);
      }

      // Confirm booking
      const result = await this.confirmBookingOnPayment(
        booking.paymentIntentId,
        payment
      );

      // Log manual retry
      await PaymentTransactionLogger.logTransaction({
        type: "booking_confirmation_manual_retry",
        bookingId,
        paymentIntentId: booking.paymentIntentId,
        retriedBy: adminUserId,
        result: result.success,
      });

      return result;
    } catch (error) {
      console.error("Error retrying booking confirmation:", error);

      // Log retry failure
      await PaymentTransactionLogger.logTransaction({
        type: "booking_confirmation_retry_failed",
        bookingId,
        retriedBy: adminUserId,
        error: error.message,
      });

      throw error;
    }
  }

  /**
   * Get booking confirmation statistics
   */
  static async getConfirmationStats() {
    try {
      const stats = await Booking.aggregate([
        {
          $match: {
            paymentStatus: "paid",
          },
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]);

      const confirmationStats = {
        total_paid_bookings: 0,
        confirmed: 0,
        confirmation_failed: 0,
        pending_confirmation: 0,
        confirmation_rate: 0,
      };

      stats.forEach((stat) => {
        confirmationStats.total_paid_bookings += stat.count;

        if (stat._id === "confirmed") {
          confirmationStats.confirmed = stat.count;
        } else if (stat._id === "confirmation_failed") {
          confirmationStats.confirmation_failed = stat.count;
        } else if (stat._id === "pending") {
          confirmationStats.pending_confirmation = stat.count;
        }
      });

      if (confirmationStats.total_paid_bookings > 0) {
        confirmationStats.confirmation_rate =
          (confirmationStats.confirmed /
            confirmationStats.total_paid_bookings) *
          100;
      }

      return confirmationStats;
    } catch (error) {
      console.error("Error getting confirmation stats:", error);
      throw error;
    }
  }
}

export default BookingConfirmationService;
