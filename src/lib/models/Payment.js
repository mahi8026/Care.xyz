import { MongoClient, ObjectId } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

export class Payment {
  constructor(data) {
    this._id = data._id || new ObjectId();
    this.bookingId = data.bookingId;
    this.userId = data.userId;
    this.stripePaymentIntentId = data.stripePaymentIntentId;
    this.stripeCustomerId = data.stripeCustomerId;
    this.amount = data.amount;
    this.currency = data.currency || "usd";
    this.status = data.status || "pending"; // pending, processing, succeeded, failed, canceled
    this.paymentMethod = data.paymentMethod;
    this.metadata = data.metadata || {};
    this.refunds = data.refunds || [];
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  static async create(paymentData) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const payment = new Payment(paymentData);
      const result = await db.collection("payments").insertOne(payment);

      return { ...payment, _id: result.insertedId };
    } catch (error) {
      console.error("Error creating payment:", error);
      throw new Error("Failed to create payment record");
    } finally {
      await client.close();
    }
  }

  static async findById(paymentId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const payment = await db.collection("payments").findOne({
        _id: new ObjectId(paymentId),
      });

      return payment ? new Payment(payment) : null;
    } catch (error) {
      console.error("Error finding payment:", error);
      throw new Error("Failed to find payment");
    } finally {
      await client.close();
    }
  }

  static async findByStripePaymentIntentId(paymentIntentId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const payment = await db.collection("payments").findOne({
        stripePaymentIntentId: paymentIntentId,
      });

      return payment ? new Payment(payment) : null;
    } catch (error) {
      console.error("Error finding payment by Stripe ID:", error);
      throw new Error("Failed to find payment");
    } finally {
      await client.close();
    }
  }

  static async findByUserId(userId, limit = 10, skip = 0) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const payments = await db
        .collection("payments")
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .toArray();

      return payments.map((payment) => new Payment(payment));
    } catch (error) {
      console.error("Error finding payments by user:", error);
      throw new Error("Failed to find user payments");
    } finally {
      await client.close();
    }
  }

  async update(updateData) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const updatedData = {
        ...updateData,
        updatedAt: new Date(),
      };

      const result = await db
        .collection("payments")
        .updateOne({ _id: this._id }, { $set: updatedData });

      if (result.modifiedCount === 1) {
        Object.assign(this, updatedData);
        return this;
      }

      throw new Error("Payment not found or not updated");
    } catch (error) {
      console.error("Error updating payment:", error);
      throw new Error("Failed to update payment");
    } finally {
      await client.close();
    }
  }

  async addRefund(refundData) {
    try {
      const refund = {
        id: refundData.id,
        amount: refundData.amount,
        currency: refundData.currency,
        reason: refundData.reason,
        status: refundData.status,
        createdAt: new Date(),
      };

      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const result = await db.collection("payments").updateOne(
        { _id: this._id },
        {
          $push: { refunds: refund },
          $set: { updatedAt: new Date() },
        }
      );

      if (result.modifiedCount === 1) {
        this.refunds.push(refund);
        this.updatedAt = new Date();
        return this;
      }

      throw new Error("Failed to add refund");
    } catch (error) {
      console.error("Error adding refund:", error);
      throw new Error("Failed to add refund to payment");
    } finally {
      await client.close();
    }
  }

  // Validation methods
  static validatePaymentData(data) {
    const errors = [];

    if (!data.bookingId) {
      errors.push("Booking ID is required");
    }

    if (!data.userId) {
      errors.push("User ID is required");
    }

    if (!data.amount || data.amount <= 0) {
      errors.push("Valid amount is required");
    }

    if (!data.stripePaymentIntentId) {
      errors.push("Stripe Payment Intent ID is required");
    }

    return errors;
  }

  // Security methods
  toSecureObject() {
    return {
      _id: this._id,
      bookingId: this.bookingId,
      userId: this.userId,
      amount: this.amount,
      currency: this.currency,
      status: this.status,
      paymentMethod: this.paymentMethod
        ? {
            type: this.paymentMethod.type,
            last4: this.paymentMethod.last4,
            brand: this.paymentMethod.brand,
          }
        : null,
      refunds: this.refunds,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
