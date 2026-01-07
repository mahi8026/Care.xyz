import sgMail from "@sendgrid/mail";

/**
 * Email Service Configuration
 * Handles all email operations using SendGrid
 */
class EmailService {
  constructor() {
    // Initialize SendGrid with API key
    if (process.env.SENDGRID_API_KEY) {
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    } else {
      console.warn("SENDGRID_API_KEY not found in environment variables");
    }

    this.config = {
      fromEmail: process.env.SENDGRID_FROM_EMAIL || "noreply@care.xyz",
      fromName: process.env.SENDGRID_FROM_NAME || "Care.xyz",
      replyTo: process.env.SENDGRID_REPLY_TO || "support@care.xyz",
      templates: {
        bookingConfirmation: process.env.SENDGRID_BOOKING_CONFIRMATION_TEMPLATE,
        paymentConfirmation: process.env.SENDGRID_PAYMENT_CONFIRMATION_TEMPLATE,
        statusUpdate: process.env.SENDGRID_STATUS_UPDATE_TEMPLATE,
        invoice: process.env.SENDGRID_INVOICE_TEMPLATE,
        welcome: process.env.SENDGRID_WELCOME_TEMPLATE,
        passwordReset: process.env.SENDGRID_PASSWORD_RESET_TEMPLATE,
      },
      retryConfig: {
        maxRetries: 3,
        retryDelay: 1000, // milliseconds
        exponentialBackoff: true,
      },
    };
  }

  /**
   * Send email using SendGrid
   * @param {Object} emailData - Email configuration object
   * @returns {Promise<Object>} - Result object with success status
   */
  async sendEmail(emailData) {
    try {
      // Validate required fields
      if (!emailData.recipient) {
        throw new Error("Recipient email is required");
      }

      if (!emailData.templateId && !emailData.subject) {
        throw new Error("Either templateId or subject is required");
      }

      const msg = {
        to: emailData.recipient,
        from: {
          email: this.config.fromEmail,
          name: this.config.fromName,
        },
        replyTo: this.config.replyTo,
      };

      // Use dynamic template if templateId provided
      if (emailData.templateId) {
        msg.templateId = emailData.templateId;
        msg.dynamicTemplateData = emailData.dynamicData || {};
      } else {
        // Use regular email with subject and content
        msg.subject = emailData.subject;
        msg.html = emailData.html || emailData.content;
        msg.text = emailData.text;
      }

      // Add attachments if provided
      if (emailData.attachments && emailData.attachments.length > 0) {
        msg.attachments = emailData.attachments;
      }

      // Send email
      const response = await sgMail.send(msg);

      return {
        success: true,
        messageId: response[0].headers["x-message-id"],
        statusCode: response[0].statusCode,
      };
    } catch (error) {
      console.error("Email sending failed:", error);

      return {
        success: false,
        error: error.message,
        code: error.code,
        statusCode: error.response?.status,
      };
    }
  }

  /**
   * Send booking confirmation email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @returns {Promise<Object>} - Result object
   */
  async sendBookingConfirmation(booking, user) {
    const templateId = this.config.templates.bookingConfirmation;

    if (!templateId) {
      console.warn("Booking confirmation template ID not configured");
      return { success: false, error: "Template not configured" };
    }

    const dynamicData = {
      userName: user.name || "Valued Customer",
      serviceName:
        booking.serviceName || booking.service?.name || "Care Service",
      date: this.formatDate(booking.scheduledDate || booking.createdAt),
      duration: `${booking.duration || 0} hours`,
      location: this.formatLocation(booking.location),
      totalCost: `$${booking.totalCost || booking.pricing?.total || 0}`,
      bookingId: booking.id || booking._id,
      specialInstructions: booking.specialInstructions || "",
      bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
        booking.id || booking._id
      }`,
    };

    return this.sendEmail({
      recipient: user.email,
      templateId,
      dynamicData,
    });
  }

  /**
   * Send payment confirmation email
   * @param {Object} payment - Payment object
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @returns {Promise<Object>} - Result object
   */
  async sendPaymentConfirmation(payment, booking, user) {
    const templateId = this.config.templates.paymentConfirmation;

    if (!templateId) {
      console.warn("Payment confirmation template ID not configured");
      return { success: false, error: "Template not configured" };
    }

    const dynamicData = {
      userName: user.name || "Valued Customer",
      receiptNumber: payment.id || payment._id,
      paymentAmount: `$${payment.amount || 0}`,
      paymentMethod: payment.paymentMethod
        ? `${payment.paymentMethod.brand} ending in ${payment.paymentMethod.last4}`
        : "Payment Method",
      serviceName:
        booking.serviceName || booking.service?.name || "Care Service",
      bookingId: booking.id || booking._id,
      itemizedCosts: {
        subtotal: `$${booking.pricing?.subtotal || 0}`,
        taxes: `$${booking.pricing?.taxes || 0}`,
        fees: `$${booking.pricing?.fees || booking.pricing?.serviceFee || 0}`,
        total: `$${booking.pricing?.total || payment.amount || 0}`,
      },
      paymentDate: this.formatDate(payment.createdAt),
      bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
        booking.id || booking._id
      }`,
    };

    return this.sendEmail({
      recipient: user.email,
      templateId,
      dynamicData,
    });
  }

  /**
   * Send booking status update email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {string} oldStatus - Previous status
   * @param {string} newStatus - New status
   * @returns {Promise<Object>} - Result object
   */
  async sendStatusUpdate(booking, user, oldStatus, newStatus) {
    const templateId = this.config.templates.statusUpdate;

    if (!templateId) {
      console.warn("Status update template ID not configured");
      return { success: false, error: "Template not configured" };
    }

    const dynamicData = {
      userName: user.name || "Valued Customer",
      serviceName:
        booking.serviceName || booking.service?.name || "Care Service",
      oldStatus: oldStatus || "Unknown",
      newStatus: newStatus || "Unknown",
      bookingId: booking.id || booking._id,
      updateReason: booking.updateReason || "",
      nextSteps: this.getNextStepsForStatus(newStatus),
      bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
        booking.id || booking._id
      }`,
    };

    return this.sendEmail({
      recipient: user.email,
      templateId,
      dynamicData,
    });
  }

  /**
   * Send invoice email
   * @param {Object} booking - Booking object
   * @param {Object} user - User object
   * @param {Buffer} invoicePdf - PDF invoice buffer (optional)
   * @returns {Promise<Object>} - Result object
   */
  async sendInvoice(booking, user, invoicePdf = null) {
    const templateId = this.config.templates.invoice;

    if (!templateId) {
      console.warn("Invoice template ID not configured");
      return { success: false, error: "Template not configured" };
    }

    const dynamicData = {
      userName: user.name || "Valued Customer",
      invoiceNumber:
        booking.invoiceNumber || `INV-${booking.id || booking._id}`,
      serviceName:
        booking.serviceName || booking.service?.name || "Care Service",
      serviceDate: this.formatDate(booking.scheduledDate || booking.createdAt),
      duration: `${booking.duration || 0} hours`,
      hourlyRate: `$${booking.hourlyRate || booking.service?.hourlyRate || 0}`,
      itemizedCosts: {
        subtotal: `$${booking.pricing?.subtotal || 0}`,
        taxes: `$${booking.pricing?.taxes || 0}`,
        fees: `$${booking.pricing?.fees || booking.pricing?.serviceFee || 0}`,
        total: `$${booking.pricing?.total || 0}`,
      },
      paymentStatus: booking.paymentStatus || "Pending",
      dueDate: booking.dueDate ? this.formatDate(booking.dueDate) : null,
      bookingUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/my-bookings/${
        booking.id || booking._id
      }`,
    };

    const emailData = {
      recipient: user.email,
      templateId,
      dynamicData,
    };

    // Add PDF attachment if provided
    if (invoicePdf) {
      emailData.attachments = [
        {
          filename: `invoice-${dynamicData.invoiceNumber}.pdf`,
          content: invoicePdf.toString("base64"),
          type: "application/pdf",
          disposition: "attachment",
        },
      ];
    }

    return this.sendEmail(emailData);
  }

  /**
   * Format date for email display
   * @param {Date|string} date - Date to format
   * @returns {string} - Formatted date string
   */
  formatDate(date) {
    if (!date) return "Not specified";

    try {
      const dateObj = new Date(date);
      return dateObj.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return "Invalid date";
    }
  }

  /**
   * Format location for email display
   * @param {Object} location - Location object
   * @returns {string} - Formatted location string
   */
  formatLocation(location) {
    if (!location) return "Location not specified";

    const parts = [];
    if (location.address) parts.push(location.address);
    if (location.area) parts.push(location.area);
    if (location.city) parts.push(location.city);
    if (location.division) parts.push(location.division);

    return parts.length > 0 ? parts.join(", ") : "Location not specified";
  }

  /**
   * Get next steps message based on booking status
   * @param {string} status - Booking status
   * @returns {string} - Next steps message
   */
  getNextStepsForStatus(status) {
    const statusMessages = {
      Pending: "We are processing your booking and will confirm shortly.",
      Confirmed:
        "Your caregiver will arrive at the scheduled time. Please ensure someone is available to receive them.",
      Completed:
        "Thank you for using Care.xyz! Please rate your experience in your booking dashboard.",
      Cancelled:
        "Your booking has been cancelled. If you paid, your refund will be processed within 3-5 business days.",
    };

    return (
      statusMessages[status] ||
      "Please check your booking dashboard for more information."
    );
  }

  /**
   * Test email configuration
   * @returns {Promise<Object>} - Test result
   */
  async testConfiguration() {
    try {
      // Send a test email to verify configuration
      const testResult = await this.sendEmail({
        recipient: this.config.fromEmail,
        subject: "Care.xyz Email Service Test",
        html: "<p>This is a test email to verify SendGrid configuration.</p>",
        text: "This is a test email to verify SendGrid configuration.",
      });

      return {
        success: testResult.success,
        message: testResult.success
          ? "Email service configuration is working correctly"
          : "Email service configuration failed",
        details: testResult,
      };
    } catch (error) {
      return {
        success: false,
        message: "Email service configuration test failed",
        error: error.message,
      };
    }
  }
}

// Create singleton instance
const emailService = new EmailService();

export default emailService;
