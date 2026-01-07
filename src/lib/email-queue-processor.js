import EmailQueue from "./models/EmailQueue.js";
import emailService from "./email-service.js";
import { dbConnect } from "./dbConnect.js";

/**
 * Email Queue Processor
 * Handles processing of queued emails with retry logic
 */
class EmailQueueProcessor {
  constructor() {
    this.isProcessing = false;
    this.processingInterval = null;
    this.config = {
      batchSize: 10,
      processingInterval: 30000, // 30 seconds
      maxConcurrentEmails: 5,
    };
  }

  /**
   * Start the email queue processor
   */
  start() {
    if (this.processingInterval) {
      console.log("Email queue processor is already running");
      return;
    }

    console.log("Starting email queue processor...");
    this.processingInterval = setInterval(() => {
      this.processQueue();
    }, this.config.processingInterval);

    // Process immediately on start
    this.processQueue();
  }

  /**
   * Stop the email queue processor
   */
  stop() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
      console.log("Email queue processor stopped");
    }
  }

  /**
   * Process pending emails in the queue
   */
  async processQueue() {
    if (this.isProcessing) {
      console.log("Email queue processing already in progress, skipping...");
      return;
    }

    try {
      this.isProcessing = true;

      // Connect to database
      await dbConnect("emailqueue");

      // Get pending emails
      const pendingEmails = await EmailQueue.getPendingEmails(
        this.config.batchSize
      );

      if (pendingEmails.length === 0) {
        return;
      }

      console.log(`Processing ${pendingEmails.length} pending emails...`);

      // Process emails in batches to avoid overwhelming the email service
      const promises = pendingEmails.map((email) => this.processEmail(email));
      await Promise.allSettled(promises);

      console.log(`Completed processing ${pendingEmails.length} emails`);
    } catch (error) {
      console.error("Error processing email queue:", error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single email
   * @param {Object} email - Email queue item
   */
  async processEmail(email) {
    try {
      console.log(
        `Processing email ${email._id} (${email.type}) to ${email.recipient}`
      );

      // Prepare email data for sending
      const emailData = {
        recipient: email.recipient,
        templateId: email.templateId,
        subject: email.subject,
        dynamicData: email.dynamicData,
        attachments: email.attachments,
      };

      // Send email
      const result = await emailService.sendEmail(emailData);

      if (result.success) {
        // Mark as sent
        await email.markAsSent(result.messageId);
        console.log(`Email ${email._id} sent successfully`);

        // Log success for analytics
        await this.logEmailEvent(email, "sent", {
          messageId: result.messageId,
        });
      } else {
        // Handle failure
        await this.handleEmailFailure(email, result.error);
      }
    } catch (error) {
      console.error(`Error processing email ${email._id}:`, error);
      await this.handleEmailFailure(email, error.message);
    }
  }

  /**
   * Handle email sending failure
   * @param {Object} email - Email queue item
   * @param {string} errorMessage - Error message
   */
  async handleEmailFailure(email, errorMessage) {
    try {
      if (email.canRetry()) {
        // Schedule retry with exponential backoff
        const retryDelay = email.nextRetryDelay;
        await email.scheduleRetry(errorMessage, retryDelay);

        console.log(
          `Email ${email._id} scheduled for retry in ${retryDelay}ms (attempt ${
            email.attempts + 1
          })`
        );

        // Log retry for analytics
        await this.logEmailEvent(email, "retry", {
          reason: errorMessage,
          nextRetry: new Date(Date.now() + retryDelay),
        });
      } else {
        // Mark as permanently failed
        await email.markAsFailed(errorMessage);

        console.error(
          `Email ${email._id} permanently failed after ${email.attempts} attempts: ${errorMessage}`
        );

        // Log failure for analytics
        await this.logEmailEvent(email, "failed", { reason: errorMessage });

        // Notify admin of critical failure
        await this.notifyAdminOfFailure(email, errorMessage);
      }
    } catch (error) {
      console.error(`Error handling email failure for ${email._id}:`, error);
    }
  }

  /**
   * Add email to queue
   * @param {Object} emailData - Email data
   * @returns {Promise<Object>} - Queued email object
   */
  async addToQueue(emailData) {
    try {
      await dbConnect("emailqueue");

      const queueItem = await EmailQueue.addToQueue({
        type: emailData.type,
        recipient: emailData.recipient,
        templateId: emailData.templateId,
        subject: emailData.subject,
        dynamicData: emailData.dynamicData,
        attachments: emailData.attachments,
        priority: emailData.priority || "normal",
        userId: emailData.userId,
        bookingId: emailData.bookingId,
        paymentId: emailData.paymentId,
        metadata: emailData.metadata,
        maxRetries: emailData.maxRetries || 3,
        scheduledAt: emailData.scheduledAt || new Date(),
      });

      console.log(
        `Email queued: ${queueItem._id} (${queueItem.type}) to ${queueItem.recipient}`
      );

      // Log queuing for analytics
      await this.logEmailEvent(queueItem, "queued");

      return queueItem;
    } catch (error) {
      console.error("Error adding email to queue:", error);
      throw error;
    }
  }

  /**
   * Queue booking confirmation email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   */
  async queueBookingConfirmation(booking, user) {
    return this.addToQueue({
      type: "booking_confirmation",
      recipient: user.email,
      templateId: emailService.config.templates.bookingConfirmation,
      dynamicData: {
        userName: user.name,
        serviceName: booking.serviceName || booking.service?.name,
        date: emailService.formatDate(
          booking.scheduledDate || booking.createdAt
        ),
        duration: `${booking.duration} hours`,
        location: emailService.formatLocation(booking.location),
        totalCost: `$${booking.totalCost || booking.pricing?.total}`,
        bookingId: booking.id || booking._id,
        bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
          booking.id || booking._id
        }`,
      },
      priority: "high",
      userId: user._id || user.id,
      bookingId: booking._id || booking.id,
    });
  }

  /**
   * Queue payment confirmation email
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   */
  async queuePaymentConfirmation(payment, booking, user) {
    return this.addToQueue({
      type: "payment_confirmation",
      recipient: user.email,
      templateId: emailService.config.templates.paymentConfirmation,
      dynamicData: {
        userName: user.name,
        receiptNumber: payment.id || payment._id,
        paymentAmount: `$${payment.amount}`,
        paymentMethod: payment.paymentMethod
          ? `${payment.paymentMethod.brand} ending in ${payment.paymentMethod.last4}`
          : "Payment Method",
        serviceName: booking.serviceName || booking.service?.name,
        bookingId: booking.id || booking._id,
        itemizedCosts: {
          subtotal: `$${booking.pricing?.subtotal || 0}`,
          taxes: `$${booking.pricing?.taxes || 0}`,
          fees: `$${booking.pricing?.fees || 0}`,
          total: `$${booking.pricing?.total || payment.amount}`,
        },
        paymentDate: emailService.formatDate(payment.createdAt),
        bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
          booking.id || booking._id
        }`,
      },
      priority: "high",
      userId: user._id || user.id,
      bookingId: booking._id || booking.id,
      paymentId: payment._id || payment.id,
    });
  }

  /**
   * Queue status update email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {string} oldStatus - Previous status
   * @param {string} newStatus - New status
   */
  async queueStatusUpdate(booking, user, oldStatus, newStatus) {
    return this.addToQueue({
      type: "status_update",
      recipient: user.email,
      templateId: emailService.config.templates.statusUpdate,
      dynamicData: {
        userName: user.name,
        serviceName: booking.serviceName || booking.service?.name,
        oldStatus,
        newStatus,
        bookingId: booking.id || booking._id,
        nextSteps: emailService.getNextStepsForStatus(newStatus),
        bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
          booking.id || booking._id
        }`,
      },
      priority: "normal",
      userId: user._id || user.id,
      bookingId: booking._id || booking.id,
    });
  }

  /**
   * Get queue statistics
   * @returns {Promise<Object>} - Queue statistics
   */
  async getQueueStats() {
    try {
      await dbConnect("emailqueue");

      const stats = await EmailQueue.getEmailStats();
      const failedEmails = await EmailQueue.getFailedEmails(10);

      const statsObj = {};
      stats.forEach((stat) => {
        statsObj[stat._id] = stat.count;
      });

      return {
        stats: statsObj,
        recentFailures: failedEmails,
        isProcessing: this.isProcessing,
      };
    } catch (error) {
      console.error("Error getting queue stats:", error);
      return { error: error.message };
    }
  }

  /**
   * Log email event for analytics
   * @param {Object} email - Email object
   * @param {string} event - Event type
   * @param {Object} data - Additional data
   */
  async logEmailEvent(email, event, data = {}) {
    try {
      // This could be expanded to use a dedicated analytics service
      console.log(`Email Event: ${event} - ${email._id}`, {
        emailId: email._id,
        type: email.type,
        recipient: email.recipient,
        event,
        timestamp: new Date(),
        ...data,
      });
    } catch (error) {
      console.error("Error logging email event:", error);
    }
  }

  /**
   * Notify admin of critical email failure
   * @param {Object} email - Failed email object
   * @param {string} errorMessage - Error message
   */
  async notifyAdminOfFailure(email, errorMessage) {
    try {
      // Send admin notification about critical email failure
      const adminEmail = process.env.ADMIN_EMAIL || "admin@care.xyz";

      await this.addToQueue({
        type: "notification",
        recipient: adminEmail,
        subject: `Critical Email Failure - ${email.type}`,
        dynamicData: {
          emailId: email._id,
          emailType: email.type,
          recipient: email.recipient,
          attempts: email.attempts,
          errorMessage,
          timestamp: new Date().toISOString(),
        },
        priority: "urgent",
        maxRetries: 1, // Don't retry admin notifications
      });
    } catch (error) {
      console.error("Error notifying admin of email failure:", error);
    }
  }
}

// Create singleton instance
const emailQueueProcessor = new EmailQueueProcessor();

export default emailQueueProcessor;
