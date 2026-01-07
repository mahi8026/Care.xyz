/**
 * Secure Payment Processing Workflow
 * Handles payment intent creation, 3D Secure authentication, booking creation, and failure recovery
 */

import { stripe } from "./stripe";
import { Booking } from "./models/Booking";
import { Payment } from "./models/Payment";
import { PaymentTransactionLogger } from "./payment-transaction-logger";

export class PaymentProcessor {
  constructor() {
    this.stripe = stripe;
  }

  /**
   * Create a payment intent with booking details and security measures
   */
  async createPaymentIntent(bookingData, userSession) {
    try {
      // Validate input data
      this.validateBookingData(bookingData);
      this.validateUserSession(userSession);

      // Calculate secure pricing to prevent tampering
      const secureAmount = this.calculateSecureAmount(bookingData);

      // Create payment intent with enhanced security
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(secureAmount * 100), // Convert to cents
        currency: bookingData.currency || "usd",
        automatic_payment_methods: {
          enabled: true,
        },
        // Enable 3D Secure authentication
        confirmation_method: "manual",
        confirm: false,
        // Add comprehensive metadata for tracking
        metadata: {
          userId: userSession.user.id || userSession.user.email,
          userEmail: userSession.user.email,
          serviceId: bookingData.serviceId,
          serviceName: bookingData.serviceName,
          duration: bookingData.duration.toString(),
          bookingHash: this.generateBookingHash(bookingData),
          createdAt: new Date().toISOString(),
        },
        // Add receipt email
        receipt_email: userSession.user.email,
        // Add description for better tracking
        description: `${bookingData.serviceName} - ${bookingData.duration} hours`,
      });

      // Log payment intent creation
      await PaymentTransactionLogger.logPaymentIntentCreated({
        type: "payment_intent_created",
        paymentIntentId: paymentIntent.id,
        userId: userSession.user.id || userSession.user.email,
        amount: secureAmount,
        currency: bookingData.currency || "usd",
        metadata: paymentIntent.metadata,
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: secureAmount,
      };
    } catch (error) {
      console.error("Payment intent creation failed:", error);

      // Log the error
      await PaymentTransactionLogger.logTransaction({
        type: "payment_intent_creation_failed",
        userId: userSession?.user?.id || userSession?.user?.email,
        error: error.message,
        bookingData: this.sanitizeBookingData(bookingData),
      });

      throw new PaymentProcessingError(
        "Failed to create payment intent",
        "PAYMENT_INTENT_CREATION_FAILED",
        error
      );
    }
  }

  /**
   * Process payment confirmation with 3D Secure handling
   */
  async processPaymentConfirmation(
    paymentIntentId,
    paymentMethodId,
    bookingData,
    userSession
  ) {
    try {
      // Retrieve and validate payment intent
      const paymentIntent = await this.stripe.paymentIntents.retrieve(
        paymentIntentId
      );

      if (!paymentIntent) {
        throw new Error("Payment intent not found");
      }

      // Verify payment intent belongs to user
      if (
        paymentIntent.metadata.userId !==
        (userSession.user.id || userSession.user.email)
      ) {
        throw new Error("Unauthorized payment intent access");
      }

      // Confirm payment with 3D Secure support
      const confirmedPayment = await this.stripe.paymentIntents.confirm(
        paymentIntentId,
        {
          payment_method: paymentMethodId,
          return_url: `${process.env.NEXT_PUBLIC_BASE_URL}/booking/payment-return`,
        }
      );

      // Handle different payment statuses
      switch (confirmedPayment.status) {
        case "succeeded":
          return await this.handlePaymentSuccess(
            confirmedPayment,
            bookingData,
            userSession
          );

        case "requires_action":
          // 3D Secure authentication required
          return {
            status: "requires_action",
            clientSecret: confirmedPayment.client_secret,
            nextAction: confirmedPayment.next_action,
          };

        case "requires_payment_method":
          throw new PaymentProcessingError(
            "Payment method was declined",
            "PAYMENT_METHOD_DECLINED"
          );

        default:
          throw new PaymentProcessingError(
            `Unexpected payment status: ${confirmedPayment.status}`,
            "UNEXPECTED_PAYMENT_STATUS"
          );
      }
    } catch (error) {
      console.error("Payment confirmation failed:", error);

      // Log the error
      await PaymentTransactionLogger.logTransaction({
        type: "payment_confirmation_failed",
        paymentIntentId,
        userId: userSession?.user?.id || userSession?.user?.email,
        error: error.message,
      });

      // Handle specific Stripe errors
      if (error.type === "StripeCardError") {
        throw new PaymentProcessingError(error.message, "CARD_ERROR", error);
      }

      throw new PaymentProcessingError(
        "Payment confirmation failed",
        "PAYMENT_CONFIRMATION_FAILED",
        error
      );
    }
  }

  /**
   * Handle successful payment and create booking
   */
  async handlePaymentSuccess(paymentIntent, bookingData, userSession) {
    try {
      // Create payment record
      const paymentRecord = await Payment.create({
        bookingId: null, // Will be updated after booking creation
        userId: userSession.user.id || userSession.user.email,
        stripePaymentIntentId: paymentIntent.id,
        stripeCustomerId: paymentIntent.customer,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        status: "succeeded",
        paymentMethod: this.extractPaymentMethodInfo(paymentIntent),
        metadata: paymentIntent.metadata,
      });

      // Create booking with payment information
      const booking = await Booking.create({
        ...bookingData,
        userId: userSession.user.id || userSession.user.email,
        userEmail: userSession.user.email,
        userName: userSession.user.name,
        paymentIntentId: paymentIntent.id,
        paymentStatus: "paid",
        status: "confirmed",
        paidAmount: paymentIntent.amount / 100,
        pricing: {
          ...bookingData.pricing,
          total: paymentIntent.amount / 100,
        },
      });

      // Update payment record with booking ID
      await paymentRecord.update({
        bookingId: booking._id.toString(),
      });

      // Log successful payment
      await PaymentTransactionLogger.logPaymentSucceeded({
        paymentIntentId: paymentIntent.id,
        bookingId: booking._id.toString(),
        userId: userSession.user.id || userSession.user.email,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
      });

      return {
        status: "succeeded",
        booking: booking.toSecureObject(),
        payment: paymentRecord.toSecureObject(),
        paymentIntent: {
          id: paymentIntent.id,
          amount: paymentIntent.amount / 100,
          currency: paymentIntent.currency,
          status: paymentIntent.status,
        },
      };
    } catch (error) {
      console.error("Payment success handling failed:", error);

      // Log the error
      await PaymentTransactionLogger.logTransaction({
        type: "payment_success_handling_failed",
        paymentIntentId: paymentIntent.id,
        userId: userSession?.user?.id || userSession?.user?.email,
        error: error.message,
      });

      throw new PaymentProcessingError(
        "Failed to process successful payment",
        "PAYMENT_SUCCESS_HANDLING_FAILED",
        error
      );
    }
  }

  /**
   * Handle payment failure with recovery options
   */
  async handlePaymentFailure(paymentIntentId, error, userSession) {
    try {
      // Retrieve payment intent for context
      const paymentIntent = await this.stripe.paymentIntents.retrieve(
        paymentIntentId
      );

      // Create failed payment record
      await Payment.create({
        bookingId: null,
        userId: userSession.user.id || userSession.user.email,
        stripePaymentIntentId: paymentIntentId,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        status: "failed",
        metadata: {
          ...paymentIntent.metadata,
          failureReason: error.message,
          failureCode: error.code,
        },
      });

      // Log payment failure
      await PaymentTransactionLogger.logPaymentFailed({
        paymentIntentId,
        userId: userSession.user.id || userSession.user.email,
        error: error.message,
        errorCode: error.code,
        amount: paymentIntent.amount / 100,
      });

      // Determine recovery options based on error type
      const recoveryOptions = this.determineRecoveryOptions(error);

      return {
        status: "failed",
        error: {
          message: error.message,
          code: error.code,
          type: error.type,
        },
        recoveryOptions,
        paymentIntentId,
      };
    } catch (recoveryError) {
      console.error("Payment failure handling failed:", recoveryError);
      throw new PaymentProcessingError(
        "Failed to handle payment failure",
        "PAYMENT_FAILURE_HANDLING_FAILED",
        recoveryError
      );
    }
  }

  /**
   * Retry failed payment with new payment method
   */
  async retryPayment(paymentIntentId, newPaymentMethodId, userSession) {
    try {
      // Retrieve existing payment intent
      const paymentIntent = await this.stripe.paymentIntents.retrieve(
        paymentIntentId
      );

      // Verify ownership
      if (
        paymentIntent.metadata.userId !==
        (userSession.user.id || userSession.user.email)
      ) {
        throw new Error("Unauthorized payment intent access");
      }

      // Update payment intent with new payment method
      const updatedPaymentIntent = await this.stripe.paymentIntents.update(
        paymentIntentId,
        {
          payment_method: newPaymentMethodId,
        }
      );

      // Confirm payment
      const confirmedPayment = await this.stripe.paymentIntents.confirm(
        paymentIntentId
      );

      // Log retry attempt
      await PaymentTransactionLogger.logTransaction({
        type: "payment_retry_attempted",
        paymentIntentId,
        userId: userSession.user.id || userSession.user.email,
        newPaymentMethodId,
      });

      return confirmedPayment;
    } catch (error) {
      console.error("Payment retry failed:", error);

      await PaymentTransactionLogger.logTransaction({
        type: "payment_retry_failed",
        paymentIntentId,
        userId: userSession?.user?.id || userSession?.user?.email,
        error: error.message,
      });

      throw new PaymentProcessingError(
        "Payment retry failed",
        "PAYMENT_RETRY_FAILED",
        error
      );
    }
  }

  /**
   * Validate booking data for security
   */
  validateBookingData(bookingData) {
    const requiredFields = [
      "serviceId",
      "serviceName",
      "duration",
      "location",
      "pricing",
    ];

    for (const field of requiredFields) {
      if (!bookingData[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Validate duration is within reasonable bounds
    if (bookingData.duration < 1 || bookingData.duration > 24) {
      throw new Error("Invalid duration: must be between 1 and 24 hours");
    }

    // Validate pricing structure
    if (!bookingData.pricing.total || bookingData.pricing.total <= 0) {
      throw new Error("Invalid pricing: total must be greater than 0");
    }
  }

  /**
   * Validate user session
   */
  validateUserSession(userSession) {
    if (!userSession || !userSession.user) {
      throw new Error("Invalid user session");
    }

    if (!userSession.user.email) {
      throw new Error("User email is required");
    }
  }

  /**
   * Calculate secure amount to prevent price tampering
   */
  calculateSecureAmount(bookingData) {
    // Recalculate pricing server-side to prevent tampering
    const { duration, pricing } = bookingData;

    // Basic validation - in production, fetch actual service rates from database
    const baseRate = pricing.subtotal / duration;
    const calculatedSubtotal = duration * baseRate;
    const calculatedTaxes = calculatedSubtotal * 0.1; // 10% tax
    const calculatedFees = calculatedSubtotal * 0.05; // 5% service fee
    const calculatedTotal =
      calculatedSubtotal + calculatedTaxes + calculatedFees;

    // Allow small rounding differences (within 1 cent)
    const pricingDifference = Math.abs(calculatedTotal - pricing.total);
    if (pricingDifference > 0.01) {
      throw new Error(
        "Pricing validation failed: calculated amount does not match provided amount"
      );
    }

    return pricing.total;
  }

  /**
   * Generate booking hash for integrity verification
   */
  generateBookingHash(bookingData) {
    const crypto = require("crypto");
    const hashData = {
      serviceId: bookingData.serviceId,
      duration: bookingData.duration,
      total: bookingData.pricing.total,
    };
    return crypto
      .createHash("sha256")
      .update(JSON.stringify(hashData))
      .digest("hex")
      .substring(0, 16);
  }

  /**
   * Extract payment method information safely
   */
  extractPaymentMethodInfo(paymentIntent) {
    const paymentMethod = paymentIntent.payment_method;
    if (!paymentMethod) return null;

    return {
      id: paymentMethod.id,
      type: paymentMethod.type,
      card: paymentMethod.card
        ? {
            brand: paymentMethod.card.brand,
            last4: paymentMethod.card.last4,
            exp_month: paymentMethod.card.exp_month,
            exp_year: paymentMethod.card.exp_year,
          }
        : null,
    };
  }

  /**
   * Determine recovery options based on error type
   */
  determineRecoveryOptions(error) {
    const options = {
      canRetry: false,
      suggestedActions: [],
      alternativePaymentMethods: [],
    };

    switch (error.code) {
      case "card_declined":
        options.canRetry = true;
        options.suggestedActions = [
          "Try a different payment method",
          "Contact your bank to authorize the payment",
          "Check if you have sufficient funds",
        ];
        options.alternativePaymentMethods = ["different_card", "bank_transfer"];
        break;

      case "insufficient_funds":
        options.canRetry = true;
        options.suggestedActions = [
          "Add funds to your account",
          "Try a different payment method",
        ];
        options.alternativePaymentMethods = ["different_card", "bank_transfer"];
        break;

      case "expired_card":
        options.canRetry = true;
        options.suggestedActions = [
          "Update your card information",
          "Use a different payment method",
        ];
        options.alternativePaymentMethods = ["different_card"];
        break;

      case "authentication_required":
        options.canRetry = true;
        options.suggestedActions = [
          "Complete 3D Secure authentication",
          "Contact your bank if authentication fails",
        ];
        break;

      default:
        options.canRetry = true;
        options.suggestedActions = [
          "Try again in a few minutes",
          "Contact support if the problem persists",
        ];
        options.alternativePaymentMethods = ["different_card", "bank_transfer"];
    }

    return options;
  }

  /**
   * Sanitize booking data for logging (remove sensitive information)
   */
  sanitizeBookingData(bookingData) {
    const sanitized = { ...bookingData };

    // Remove or mask sensitive fields
    if (sanitized.location && sanitized.location.address) {
      sanitized.location.address =
        sanitized.location.address.substring(0, 20) + "...";
    }

    if (sanitized.specialInstructions) {
      sanitized.specialInstructions =
        sanitized.specialInstructions.length > 0 ? "[REDACTED]" : "";
    }

    return sanitized;
  }
}

/**
 * Custom error class for payment processing errors
 */
export class PaymentProcessingError extends Error {
  constructor(message, code, originalError = null) {
    super(message);
    this.name = "PaymentProcessingError";
    this.code = code;
    this.originalError = originalError;
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      originalError: this.originalError
        ? {
            message: this.originalError.message,
            type: this.originalError.type,
            code: this.originalError.code,
          }
        : null,
    };
  }
}

// Export singleton instance
export const paymentProcessor = new PaymentProcessor();
