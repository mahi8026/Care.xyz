/**
 * Payment Status Manager Tests
 * Basic tests for payment status management functionality
 */

import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";

// Mock dependencies
jest.mock("../models/Payment.js");
jest.mock("../models/Booking.js");
jest.mock("../models/User.js");
jest.mock("../stripe.js");
jest.mock("../payment-transaction-logger.js");
jest.mock("../email-notifications.js");
jest.mock("../booking-confirmation-service.js");

describe("PaymentStatusManager", () => {
  let paymentStatusManager;
  let mockPayment;
  let mockBooking;
  let mockUser;

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Import after mocking
    const { PaymentStatusManager } = await import(
      "../payment-status-manager.js"
    );
    paymentStatusManager = new PaymentStatusManager();

    // Setup mock objects
    mockPayment = {
      _id: "payment_123",
      stripePaymentIntentId: "pi_test_123",
      userId: "user_123",
      amount: 100,
      currency: "usd",
      status: "pending",
      update: jest.fn(),
      toSecureObject: jest.fn(() => ({ id: "payment_123", status: "pending" })),
    };

    mockBooking = {
      _id: "booking_123",
      userId: "user_123",
      status: "pending",
      paymentStatus: "unpaid",
      updatePaymentStatus: jest.fn(),
      toSecureObject: jest.fn(() => ({ id: "booking_123", status: "pending" })),
    };

    mockUser = {
      _id: "user_123",
      email: "test@example.com",
      name: "Test User",
    };
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("updatePaymentStatus", () => {
    it("should update payment status successfully", async () => {
      // Mock Payment.findByStripePaymentIntentId
      const { Payment } = await import("../models/Payment.js");
      Payment.findByStripePaymentIntentId.mockResolvedValue(mockPayment);

      // Mock Booking.findById
      const { Booking } = await import("../models/Booking.js");
      Booking.findById.mockResolvedValue(mockBooking);

      mockPayment.update.mockResolvedValue(mockPayment);

      const result = await paymentStatusManager.updatePaymentStatus(
        "pi_test_123",
        "succeeded",
        { amount: 100 }
      );

      expect(result.success).toBe(true);
      expect(mockPayment.update).toHaveBeenCalledWith({
        status: "succeeded",
        amount: 100,
      });
    });

    it("should handle payment not found error", async () => {
      // Mock Payment.findByStripePaymentIntentId to return null
      const { Payment } = await import("../models/Payment.js");
      Payment.findByStripePaymentIntentId.mockResolvedValue(null);

      await expect(
        paymentStatusManager.updatePaymentStatus("pi_nonexistent", "succeeded")
      ).rejects.toThrow("Payment not found for intent: pi_nonexistent");
    });
  });

  describe("processRefund", () => {
    it("should process full refund successfully", async () => {
      // Mock Payment.findByStripePaymentIntentId
      const { Payment } = await import("../models/Payment.js");
      Payment.findByStripePaymentIntentId.mockResolvedValue({
        ...mockPayment,
        status: "succeeded",
        refunds: [],
        addRefund: jest.fn(),
      });

      // Mock stripe refund creation
      const { stripe } = await import("../stripe.js");
      stripe.refunds = {
        create: jest.fn().mockResolvedValue({
          id: "re_test_123",
          amount: 10000, // $100 in cents
          status: "succeeded",
        }),
      };

      const result = await paymentStatusManager.processRefund(
        "pi_test_123",
        100,
        "requested_by_customer"
      );

      expect(result.success).toBe(true);
      expect(result.refund.amount).toBe(100);
      expect(stripe.refunds.create).toHaveBeenCalledWith({
        payment_intent: "pi_test_123",
        amount: 10000,
        reason: "requested_by_customer",
        metadata: expect.any(Object),
      });
    });

    it("should reject refund for non-succeeded payment", async () => {
      // Mock Payment.findByStripePaymentIntentId
      const { Payment } = await import("../models/Payment.js");
      Payment.findByStripePaymentIntentId.mockResolvedValue({
        ...mockPayment,
        status: "failed",
      });

      await expect(
        paymentStatusManager.processRefund("pi_test_123", 100)
      ).rejects.toThrow("Payment cannot be refunded. Current status: failed");
    });
  });

  describe("getPaymentStatus", () => {
    it("should return payment status with booking info", async () => {
      // Mock Payment.findByStripePaymentIntentId
      const { Payment } = await import("../models/Payment.js");
      Payment.findByStripePaymentIntentId.mockResolvedValue({
        ...mockPayment,
        bookingId: "booking_123",
      });

      // Mock Booking.findById
      const { Booking } = await import("../models/Booking.js");
      Booking.findById.mockResolvedValue(mockBooking);

      // Mock stripe payment intent retrieval
      const { stripe } = await import("../stripe.js");
      stripe.paymentIntents = {
        retrieve: jest.fn().mockResolvedValue({
          id: "pi_test_123",
          status: "pending",
        }),
      };

      const result = await paymentStatusManager.getPaymentStatus("pi_test_123");

      expect(result.success).toBe(true);
      expect(result.payment).toBeDefined();
      expect(result.booking).toBeDefined();
      expect(result.statusMatch).toBe(true);
    });
  });

  describe("status callbacks", () => {
    it("should register and trigger status callbacks", async () => {
      const callback = jest.fn();
      const paymentIntentId = "pi_test_123";
      const statusData = { status: "succeeded", timestamp: new Date() };

      // Register callback
      paymentStatusManager.registerStatusCallback(paymentIntentId, callback);

      // Trigger callback
      await paymentStatusManager.triggerStatusCallbacks(
        paymentIntentId,
        statusData
      );

      expect(callback).toHaveBeenCalledWith(statusData);
    });

    it("should unregister status callbacks", () => {
      const callback = jest.fn();
      const paymentIntentId = "pi_test_123";

      // Register callback
      paymentStatusManager.registerStatusCallback(paymentIntentId, callback);
      expect(
        paymentStatusManager.statusUpdateCallbacks.has(paymentIntentId)
      ).toBe(true);

      // Unregister callback
      paymentStatusManager.unregisterStatusCallback(paymentIntentId, callback);
      expect(
        paymentStatusManager.statusUpdateCallbacks.has(paymentIntentId)
      ).toBe(false);
    });
  });
});

// Export test configuration
const testConfig = {
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testMatch: ["**/__tests__/**/*.test.js"],
  collectCoverageFrom: [
    "src/lib/**/*.js",
    "!src/lib/**/*.test.js",
    "!src/lib/__tests__/**",
  ],
};

export default testConfig;
