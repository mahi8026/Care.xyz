import { MongoClient, ObjectId } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

/**
 * Payment Transaction Logger
 * Provides secure logging and audit trail for all payment-related transactions
 */
export class PaymentTransactionLogger {
  /**
   * Log a payment transaction event
   */
  static async logTransaction(transactionData) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const logEntry = {
        _id: new ObjectId(),
        transactionId: transactionData.transactionId,
        type: transactionData.type, // payment_intent_created, payment_succeeded, payment_failed, refund_created, etc.
        userId: transactionData.userId,
        bookingId: transactionData.bookingId,
        paymentIntentId: transactionData.paymentIntentId,
        amount: transactionData.amount,
        currency: transactionData.currency,
        status: transactionData.status,
        metadata: transactionData.metadata || {},
        ipAddress: transactionData.ipAddress,
        userAgent: transactionData.userAgent,
        timestamp: new Date(),

        // Security fields
        checksum: generateChecksum(transactionData),
        source: transactionData.source || "system",
      };

      await db.collection("payment_transaction_logs").insertOne(logEntry);

      return logEntry;
    } catch (error) {
      console.error("Error logging payment transaction:", error);
      // Don't throw error to avoid breaking payment flow
      return null;
    } finally {
      await client.close();
    }
  }

  /**
   * Log payment intent creation
   */
  static async logPaymentIntentCreated(data) {
    return await this.logTransaction({
      ...data,
      type: "payment_intent_created",
      status: "created",
    });
  }

  /**
   * Log successful payment
   */
  static async logPaymentSucceeded(data) {
    return await this.logTransaction({
      ...data,
      type: "payment_succeeded",
      status: "succeeded",
    });
  }

  /**
   * Log failed payment
   */
  static async logPaymentFailed(data) {
    return await this.logTransaction({
      ...data,
      type: "payment_failed",
      status: "failed",
    });
  }

  /**
   * Log refund creation
   */
  static async logRefundCreated(data) {
    return await this.logTransaction({
      ...data,
      type: "refund_created",
      status: "processing",
    });
  }

  /**
   * Log refund completion
   */
  static async logRefundSucceeded(data) {
    return await this.logTransaction({
      ...data,
      type: "refund_succeeded",
      status: "succeeded",
    });
  }

  /**
   * Log payment method attachment
   */
  static async logPaymentMethodAttached(data) {
    return await this.logTransaction({
      ...data,
      type: "payment_method_attached",
      status: "attached",
    });
  }

  /**
   * Log payment method detachment
   */
  static async logPaymentMethodDetached(data) {
    return await this.logTransaction({
      ...data,
      type: "payment_method_detached",
      status: "detached",
    });
  }

  /**
   * Get transaction logs for a user
   */
  static async getUserTransactionLogs(userId, limit = 50, skip = 0) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const logs = await db
        .collection("payment_transaction_logs")
        .find({ userId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .toArray();

      return logs;
    } catch (error) {
      console.error("Error retrieving user transaction logs:", error);
      throw new Error("Failed to retrieve transaction logs");
    } finally {
      await client.close();
    }
  }

  /**
   * Get transaction logs for a booking
   */
  static async getBookingTransactionLogs(bookingId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const logs = await db
        .collection("payment_transaction_logs")
        .find({ bookingId })
        .sort({ timestamp: -1 })
        .toArray();

      return logs;
    } catch (error) {
      console.error("Error retrieving booking transaction logs:", error);
      throw new Error("Failed to retrieve transaction logs");
    } finally {
      await client.close();
    }
  }

  /**
   * Get transaction logs for a payment intent
   */
  static async getPaymentIntentLogs(paymentIntentId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const logs = await db
        .collection("payment_transaction_logs")
        .find({ paymentIntentId })
        .sort({ timestamp: -1 })
        .toArray();

      return logs;
    } catch (error) {
      console.error("Error retrieving payment intent logs:", error);
      throw new Error("Failed to retrieve transaction logs");
    } finally {
      await client.close();
    }
  }

  /**
   * Search transaction logs with filters
   */
  static async searchTransactionLogs(filters = {}, limit = 100, skip = 0) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const query = {};

      if (filters.userId) query.userId = filters.userId;
      if (filters.type) query.type = filters.type;
      if (filters.status) query.status = filters.status;
      if (filters.dateFrom || filters.dateTo) {
        query.timestamp = {};
        if (filters.dateFrom) query.timestamp.$gte = new Date(filters.dateFrom);
        if (filters.dateTo) query.timestamp.$lte = new Date(filters.dateTo);
      }
      if (filters.amountMin || filters.amountMax) {
        query.amount = {};
        if (filters.amountMin) query.amount.$gte = filters.amountMin;
        if (filters.amountMax) query.amount.$lte = filters.amountMax;
      }

      const logs = await db
        .collection("payment_transaction_logs")
        .find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .toArray();

      return logs;
    } catch (error) {
      console.error("Error searching transaction logs:", error);
      throw new Error("Failed to search transaction logs");
    } finally {
      await client.close();
    }
  }

  /**
   * Get transaction statistics
   */
  static async getTransactionStats(filters = {}) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const matchStage = {};
      if (filters.dateFrom || filters.dateTo) {
        matchStage.timestamp = {};
        if (filters.dateFrom)
          matchStage.timestamp.$gte = new Date(filters.dateFrom);
        if (filters.dateTo)
          matchStage.timestamp.$lte = new Date(filters.dateTo);
      }

      const pipeline = [
        { $match: matchStage },
        {
          $group: {
            _id: "$type",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
            avgAmount: { $avg: "$amount" },
          },
        },
      ];

      const stats = await db
        .collection("payment_transaction_logs")
        .aggregate(pipeline)
        .toArray();

      return stats;
    } catch (error) {
      console.error("Error getting transaction stats:", error);
      throw new Error("Failed to get transaction statistics");
    } finally {
      await client.close();
    }
  }
}

/**
 * Generate a checksum for transaction data integrity
 */
function generateChecksum(data) {
  const crypto = require("crypto");
  const dataString = JSON.stringify({
    transactionId: data.transactionId,
    type: data.type,
    userId: data.userId,
    amount: data.amount,
    timestamp: data.timestamp,
  });

  return crypto.createHash("sha256").update(dataString).digest("hex");
}

/**
 * Verify transaction data integrity
 */
export function verifyTransactionChecksum(logEntry) {
  const expectedChecksum = generateChecksum(logEntry);
  return logEntry.checksum === expectedChecksum;
}
