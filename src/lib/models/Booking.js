import { MongoClient, ObjectId } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

export class Booking {
  constructor(data) {
    this._id = data._id || new ObjectId();
    this.userId = data.userId;
    this.serviceId = data.serviceId;
    this.serviceName = data.serviceName;
    this.userName = data.userName;
    this.userEmail = data.userEmail;
    this.userPhone = data.userPhone;
    this.duration = data.duration;
    this.totalCost = data.totalCost;
    this.location = data.location;
    this.specialInstructions = data.specialInstructions;
    this.scheduledDate = data.scheduledDate;

    // Enhanced payment tracking fields
    this.status = data.status || "pending"; // pending, confirmed, in_progress, completed, canceled, payment_failed
    this.paymentStatus = data.paymentStatus || "unpaid"; // unpaid, pending, paid, failed, refunded, partially_refunded
    this.paymentIntentId = data.paymentIntentId;
    this.paymentMethodId = data.paymentMethodId;
    this.paidAmount = data.paidAmount || 0;
    this.refundedAmount = data.refundedAmount || 0;

    // Pricing breakdown
    this.pricing = data.pricing || {
      baseRate: data.baseRate || 0,
      subtotal: data.subtotal || data.totalCost || 0,
      taxes: data.taxes || 0,
      fees: data.fees || 0,
      total: data.total || data.totalCost || 0,
      currency: data.currency || "usd",
    };

    // Timestamps
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.confirmedAt = data.confirmedAt;
    this.completedAt = data.completedAt;
    this.canceledAt = data.canceledAt;
  }

  static async create(bookingData) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const booking = new Booking(bookingData);
      const result = await db.collection("bookings").insertOne(booking);

      return { ...booking, _id: result.insertedId };
    } catch (error) {
      console.error("Error creating booking:", error);
      throw new Error("Failed to create booking");
    } finally {
      await client.close();
    }
  }

  static async findById(bookingId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const booking = await db.collection("bookings").findOne({
        _id: new ObjectId(bookingId),
      });

      return booking ? new Booking(booking) : null;
    } catch (error) {
      console.error("Error finding booking:", error);
      throw new Error("Failed to find booking");
    } finally {
      await client.close();
    }
  }

  static async findByUserId(userId, limit = 10, skip = 0) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const bookings = await db
        .collection("bookings")
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .toArray();

      return bookings.map((booking) => new Booking(booking));
    } catch (error) {
      console.error("Error finding bookings by user:", error);
      throw new Error("Failed to find user bookings");
    } finally {
      await client.close();
    }
  }

  static async findByPaymentIntentId(paymentIntentId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const booking = await db.collection("bookings").findOne({
        paymentIntentId,
      });

      return booking ? new Booking(booking) : null;
    } catch (error) {
      console.error("Error finding booking by payment intent:", error);
      throw new Error("Failed to find booking");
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

      // Set status-specific timestamps
      if (updateData.status === "confirmed" && !this.confirmedAt) {
        updatedData.confirmedAt = new Date();
      }
      if (updateData.status === "completed" && !this.completedAt) {
        updatedData.completedAt = new Date();
      }
      if (updateData.status === "canceled" && !this.canceledAt) {
        updatedData.canceledAt = new Date();
      }

      const result = await db
        .collection("bookings")
        .updateOne({ _id: this._id }, { $set: updatedData });

      if (result.modifiedCount === 1) {
        Object.assign(this, updatedData);
        return this;
      }

      throw new Error("Booking not found or not updated");
    } catch (error) {
      console.error("Error updating booking:", error);
      throw new Error("Failed to update booking");
    } finally {
      await client.close();
    }
  }

  async updatePaymentStatus(paymentStatus, paymentData = {}) {
    try {
      const updateData = {
        paymentStatus,
        ...paymentData,
      };

      // Update booking status based on payment status
      if (paymentStatus === "paid" && this.status === "pending") {
        updateData.status = "confirmed";
      } else if (paymentStatus === "failed") {
        updateData.status = "payment_failed";
      }

      return await this.update(updateData);
    } catch (error) {
      console.error("Error updating payment status:", error);
      throw new Error("Failed to update payment status");
    }
  }

  // Validation methods
  static validateBookingData(data) {
    const errors = [];

    if (!data.userId) {
      errors.push("User ID is required");
    }

    if (!data.serviceId) {
      errors.push("Service ID is required");
    }

    if (!data.serviceName) {
      errors.push("Service name is required");
    }

    if (!data.duration || data.duration <= 0) {
      errors.push("Valid duration is required");
    }

    if (!data.totalCost || data.totalCost <= 0) {
      errors.push("Valid total cost is required");
    }

    if (!data.location || !data.location.address) {
      errors.push("Valid location is required");
    }

    return errors;
  }

  // Business logic methods
  canBeCanceled() {
    const cancelableStatuses = ["pending", "confirmed"];
    return cancelableStatuses.includes(this.status);
  }

  canBeModified() {
    const modifiableStatuses = ["pending"];
    return modifiableStatuses.includes(this.status);
  }

  isRefundable() {
    return (
      this.paymentStatus === "paid" &&
      ["confirmed", "canceled"].includes(this.status)
    );
  }

  calculateRefundAmount(cancellationPolicy = {}) {
    if (!this.isRefundable()) return 0;

    const {
      fullRefundHours = 24,
      partialRefundHours = 2,
      partialRefundPercentage = 0.5,
    } = cancellationPolicy;

    if (!this.scheduledDate) return this.paidAmount;

    const hoursUntilService =
      (new Date(this.scheduledDate) - new Date()) / (1000 * 60 * 60);

    if (hoursUntilService >= fullRefundHours) {
      return this.paidAmount;
    } else if (hoursUntilService >= partialRefundHours) {
      return this.paidAmount * partialRefundPercentage;
    } else {
      return 0;
    }
  }

  // Security methods
  toSecureObject() {
    return {
      _id: this._id,
      serviceId: this.serviceId,
      serviceName: this.serviceName,
      duration: this.duration,
      totalCost: this.totalCost,
      location: this.location,
      specialInstructions: this.specialInstructions,
      scheduledDate: this.scheduledDate,
      status: this.status,
      paymentStatus: this.paymentStatus,
      paidAmount: this.paidAmount,
      refundedAmount: this.refundedAmount,
      pricing: this.pricing,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      confirmedAt: this.confirmedAt,
      completedAt: this.completedAt,
      canceledAt: this.canceledAt,
    };
  }
}
