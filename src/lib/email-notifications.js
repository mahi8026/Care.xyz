import emailQueueProcessor from "./email-queue-processor.js";
import emailService from "./email-service.js";

/**
 * Email Notifications Utility
 * High-level functions for triggering email notifications
 */
class EmailNotifications {
  /**
   * Send booking confirmation email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {boolean} immediate - Send immediately or queue (default: queue)
   */
  static async sendBookingConfirmation(booking, user, immediate = false) {
    try {
      if (immediate) {
        // Send immediately
        const result = await emailService.sendBookingConfirmation(
          booking,
          user
        );
        console.log(
          `Booking confirmation email sent immediately to ${user.email}:`,
          result
        );
        return result;
      } else {
        // Queue for processing
        const queueResult = await emailQueueProcessor.queueBookingConfirmation(
          booking,
          user
        );
        console.log(
          `Booking confirmation email queued for ${user.email}:`,
          queueResult._id
        );
        return { success: true, queued: true, queueId: queueResult._id };
      }
    } catch (error) {
      console.error("Error sending booking confirmation email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send payment confirmation email
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {boolean} immediate - Send immediately or queue (default: queue)
   */
  static async sendPaymentConfirmation(
    payment,
    booking,
    user,
    immediate = false
  ) {
    try {
      if (immediate) {
        // Send immediately
        const result = await emailService.sendPaymentConfirmation(
          payment,
          booking,
          user
        );
        console.log(
          `Payment confirmation email sent immediately to ${user.email}:`,
          result
        );
        return result;
      } else {
        // Queue for processing
        const queueResult = await emailQueueProcessor.queuePaymentConfirmation(
          payment,
          booking,
          user
        );
        console.log(
          `Payment confirmation email queued for ${user.email}:`,
          queueResult._id
        );
        return { success: true, queued: true, queueId: queueResult._id };
      }
    } catch (error) {
      console.error("Error sending payment confirmation email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send booking status update email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {string} oldStatus - Previous status
   * @param {string} newStatus - New status
   * @param {boolean} immediate - Send immediately or queue (default: queue)
   */
  static async sendStatusUpdate(
    booking,
    user,
    oldStatus,
    newStatus,
    immediate = false
  ) {
    try {
      // Don't send email for certain status transitions
      const skipStatuses = ["Pending"]; // Don't send email when initially set to pending
      if (skipStatuses.includes(newStatus) && !oldStatus) {
        console.log(
          `Skipping status update email for initial ${newStatus} status`
        );
        return { success: true, skipped: true, reason: "Initial status" };
      }

      if (immediate) {
        // Send immediately
        const result = await emailService.sendStatusUpdate(
          booking,
          user,
          oldStatus,
          newStatus
        );
        console.log(
          `Status update email sent immediately to ${user.email}:`,
          result
        );
        return result;
      } else {
        // Queue for processing
        const queueResult = await emailQueueProcessor.queueStatusUpdate(
          booking,
          user,
          oldStatus,
          newStatus
        );
        console.log(
          `Status update email queued for ${user.email}:`,
          queueResult._id
        );
        return { success: true, queued: true, queueId: queueResult._id };
      }
    } catch (error) {
      console.error("Error sending status update email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send invoice email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {Buffer} invoicePdf - PDF invoice buffer (optional)
   * @param {boolean} immediate - Send immediately or queue (default: queue)
   */
  static async sendInvoice(
    booking,
    user,
    invoicePdf = null,
    immediate = false
  ) {
    try {
      if (immediate) {
        // Send immediately
        const result = await emailService.sendInvoice(
          booking,
          user,
          invoicePdf
        );
        console.log(`Invoice email sent immediately to ${user.email}:`, result);
        return result;
      } else {
        // Queue for processing
        const attachments = invoicePdf
          ? [
              {
                filename: `invoice-${booking.id || booking._id}.pdf`,
                content: invoicePdf.toString("base64"),
                type: "application/pdf",
                disposition: "attachment",
              },
            ]
          : [];

        const queueResult = await emailQueueProcessor.addToQueue({
          type: "invoice",
          recipient: user.email,
          templateId: emailService.config.templates.invoice,
          dynamicData: {
            userName: user.name,
            invoiceNumber:
              booking.invoiceNumber || `INV-${booking.id || booking._id}`,
            serviceName: booking.serviceName || booking.service?.name,
            serviceDate: emailService.formatDate(
              booking.scheduledDate || booking.createdAt
            ),
            duration: `${booking.duration} hours`,
            hourlyRate: `$${
              booking.hourlyRate || booking.service?.hourlyRate || 0
            }`,
            itemizedCosts: {
              subtotal: `$${booking.pricing?.subtotal || 0}`,
              taxes: `$${booking.pricing?.taxes || 0}`,
              fees: `$${booking.pricing?.fees || 0}`,
              total: `$${booking.pricing?.total || 0}`,
            },
            paymentStatus: booking.paymentStatus || "Pending",
            dueDate: booking.dueDate
              ? emailService.formatDate(booking.dueDate)
              : null,
            bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
              booking.id || booking._id
            }`,
          },
          attachments,
          priority: "normal",
          userId: user._id || user.id,
          bookingId: booking._id || booking.id,
        });

        console.log(`Invoice email queued for ${user.email}:`, queueResult._id);
        return { success: true, queued: true, queueId: queueResult._id };
      }
    } catch (error) {
      console.error("Error sending invoice email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send welcome email to new users
   * @param {Object} user - User object
   * @param {boolean} immediate - Send immediately or queue (default: queue)
   */
  static async sendWelcomeEmail(user, immediate = false) {
    try {
      const templateId = emailService.config.templates.welcome;

      if (!templateId) {
        console.warn("Welcome email template not configured");
        return { success: false, error: "Template not configured" };
      }

      const emailData = {
        type: "welcome",
        recipient: user.email,
        templateId,
        dynamicData: {
          userName: user.name || "Valued Customer",
          userEmail: user.email,
          joinDate: emailService.formatDate(user.createdAt || new Date()),
          dashboardUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings`,
          servicesUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/#services`,
        },
        priority: "normal",
        userId: user._id || user.id,
      };

      if (immediate) {
        const result = await emailService.sendEmail(emailData);
        console.log(`Welcome email sent immediately to ${user.email}:`, result);
        return result;
      } else {
        const queueResult = await emailQueueProcessor.addToQueue(emailData);
        console.log(`Welcome email queued for ${user.email}:`, queueResult._id);
        return { success: true, queued: true, queueId: queueResult._id };
      }
    } catch (error) {
      console.error("Error sending welcome email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send password reset email
   * @param {Object} user - User object
   * @param {string} resetToken - Password reset token
   * @param {boolean} immediate - Send immediately or queue (default: true for security)
   */
  static async sendPasswordReset(user, resetToken, immediate = true) {
    try {
      const templateId = emailService.config.templates.passwordReset;

      if (!templateId) {
        console.warn("Password reset email template not configured");
        return { success: false, error: "Template not configured" };
      }

      const resetUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/reset-password?token=${resetToken}`;

      const emailData = {
        type: "password_reset",
        recipient: user.email,
        templateId,
        dynamicData: {
          userName: user.name || "User",
          resetUrl,
          expiryTime: "1 hour",
          requestTime: emailService.formatDate(new Date()),
        },
        priority: "high",
        userId: user._id || user.id,
        maxRetries: 1, // Don't retry password reset emails multiple times
      };

      if (immediate) {
        const result = await emailService.sendEmail(emailData);
        console.log(
          `Password reset email sent immediately to ${user.email}:`,
          result
        );
        return result;
      } else {
        const queueResult = await emailQueueProcessor.addToQueue(emailData);
        console.log(
          `Password reset email queued for ${user.email}:`,
          queueResult._id
        );
        return { success: true, queued: true, queueId: queueResult._id };
      }
    } catch (error) {
      console.error("Error sending password reset email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send booking reminder email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {number} hoursBeforeService - Hours before service starts
   */
  static async sendBookingReminder(booking, user, hoursBeforeService = 24) {
    try {
      const emailData = {
        type: "reminder",
        recipient: user.email,
        subject: `Reminder: Your ${
          booking.serviceName || "Care Service"
        } appointment is in ${hoursBeforeService} hours`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Booking Reminder</h2>
            <p>Hello ${user.name || "Valued Customer"},</p>
            <p>This is a friendly reminder that your care service appointment is scheduled for:</p>
            <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Service:</strong> ${
                booking.serviceName || "Care Service"
              }</p>
              <p><strong>Date & Time:</strong> ${emailService.formatDate(
                booking.scheduledDate
              )}</p>
              <p><strong>Duration:</strong> ${booking.duration} hours</p>
              <p><strong>Location:</strong> ${emailService.formatLocation(
                booking.location
              )}</p>
            </div>
            <p>Please ensure someone is available to receive the caregiver at the scheduled time.</p>
            <p>If you need to make any changes, please contact us as soon as possible.</p>
            <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
          booking.id || booking._id
        }" 
               style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
               View Booking Details
            </a></p>
          </div>
        `,
        priority: "normal",
        userId: user._id || user.id,
        bookingId: booking._id || booking.id,
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000), // Send in 5 minutes for testing
      };

      const queueResult = await emailQueueProcessor.addToQueue(emailData);
      console.log(
        `Booking reminder email queued for ${user.email}:`,
        queueResult._id
      );
      return { success: true, queued: true, queueId: queueResult._id };
    } catch (error) {
      console.error("Error sending booking reminder email:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Initialize email queue processor
   * Should be called when the application starts
   */
  static initializeEmailProcessor() {
    try {
      // Start the email queue processor
      emailQueueProcessor.start();
      console.log("Email notification system initialized successfully");
      return { success: true };
    } catch (error) {
      console.error("Error initializing email notification system:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get email notification statistics
   */
  static async getEmailStats() {
    try {
      return await emailQueueProcessor.getQueueStats();
    } catch (error) {
      console.error("Error getting email stats:", error);
      return { error: error.message };
    }
  }
}

export default EmailNotifications;
