import { MongoClient, ObjectId } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

export class PaymentMethod {
  constructor(data) {
    this._id = data._id || new ObjectId();
    this.userId = data.userId;
    this.stripePaymentMethodId = data.stripePaymentMethodId;
    this.stripeCustomerId = data.stripeCustomerId;
    this.type = data.type; // card, bank_account, etc.
    this.isDefault = data.isDefault || false;

    // Card-specific information (tokenized/safe)
    this.card = data.card
      ? {
          brand: data.card.brand,
          last4: data.card.last4,
          exp_month: data.card.exp_month,
          exp_year: data.card.exp_year,
          funding: data.card.funding,
          country: data.card.country,
        }
      : null;

    // Bank account information (tokenized/safe)
    this.bankAccount = data.bankAccount
      ? {
          bank_name: data.bankAccount.bank_name,
          last4: data.bankAccount.last4,
          account_type: data.bankAccount.account_type,
          routing_number: data.bankAccount.routing_number,
        }
      : null;

    // Metadata and timestamps
    this.metadata = data.metadata || {};
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  static async create(paymentMethodData) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const paymentMethod = new PaymentMethod(paymentMethodData);
      const result = await db
        .collection("payment_methods")
        .insertOne(paymentMethod);

      return { ...paymentMethod, _id: result.insertedId };
    } catch (error) {
      console.error("Error creating payment method:", error);
      throw new Error("Failed to create payment method");
    } finally {
      await client.close();
    }
  }

  static async findById(paymentMethodId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const paymentMethod = await db.collection("payment_methods").findOne({
        _id: new ObjectId(paymentMethodId),
      });

      return paymentMethod ? new PaymentMethod(paymentMethod) : null;
    } catch (error) {
      console.error("Error finding payment method:", error);
      throw new Error("Failed to find payment method");
    } finally {
      await client.close();
    }
  }

  static async findByStripeId(stripePaymentMethodId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const paymentMethod = await db.collection("payment_methods").findOne({
        stripePaymentMethodId,
      });

      return paymentMethod ? new PaymentMethod(paymentMethod) : null;
    } catch (error) {
      console.error("Error finding payment method by Stripe ID:", error);
      throw new Error("Failed to find payment method");
    } finally {
      await client.close();
    }
  }

  static async findByUserId(userId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const paymentMethods = await db
        .collection("payment_methods")
        .find({ userId })
        .sort({ isDefault: -1, createdAt: -1 })
        .toArray();

      return paymentMethods.map((pm) => new PaymentMethod(pm));
    } catch (error) {
      console.error("Error finding payment methods by user:", error);
      throw new Error("Failed to find user payment methods");
    } finally {
      await client.close();
    }
  }

  static async findDefaultByUserId(userId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const paymentMethod = await db.collection("payment_methods").findOne({
        userId,
        isDefault: true,
      });

      return paymentMethod ? new PaymentMethod(paymentMethod) : null;
    } catch (error) {
      console.error("Error finding default payment method:", error);
      throw new Error("Failed to find default payment method");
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
        .collection("payment_methods")
        .updateOne({ _id: this._id }, { $set: updatedData });

      if (result.modifiedCount === 1) {
        Object.assign(this, updatedData);
        return this;
      }

      throw new Error("Payment method not found or not updated");
    } catch (error) {
      console.error("Error updating payment method:", error);
      throw new Error("Failed to update payment method");
    } finally {
      await client.close();
    }
  }

  async setAsDefault() {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      // First, unset all other payment methods as default for this user
      await db
        .collection("payment_methods")
        .updateMany(
          { userId: this.userId, _id: { $ne: this._id } },
          { $set: { isDefault: false, updatedAt: new Date() } }
        );

      // Then set this payment method as default
      const result = await db
        .collection("payment_methods")
        .updateOne(
          { _id: this._id },
          { $set: { isDefault: true, updatedAt: new Date() } }
        );

      if (result.modifiedCount === 1) {
        this.isDefault = true;
        this.updatedAt = new Date();
        return this;
      }

      throw new Error("Failed to set payment method as default");
    } catch (error) {
      console.error("Error setting payment method as default:", error);
      throw new Error("Failed to set payment method as default");
    } finally {
      await client.close();
    }
  }

  async delete() {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const result = await db.collection("payment_methods").deleteOne({
        _id: this._id,
      });

      return result.deletedCount === 1;
    } catch (error) {
      console.error("Error deleting payment method:", error);
      throw new Error("Failed to delete payment method");
    } finally {
      await client.close();
    }
  }

  // Validation methods
  static validatePaymentMethodData(data) {
    const errors = [];

    if (!data.userId) {
      errors.push("User ID is required");
    }

    if (!data.stripePaymentMethodId) {
      errors.push("Stripe Payment Method ID is required");
    }

    if (!data.type) {
      errors.push("Payment method type is required");
    }

    return errors;
  }

  // Display methods
  getDisplayName() {
    if (this.card) {
      return `${this.card.brand.toUpperCase()} •••• ${this.card.last4}`;
    }

    if (this.bankAccount) {
      return `${this.bankAccount.bank_name} •••• ${this.bankAccount.last4}`;
    }

    return `${this.type.toUpperCase()} Payment Method`;
  }

  isExpired() {
    if (!this.card) return false;

    const now = new Date();
    const expDate = new Date(this.card.exp_year, this.card.exp_month - 1);

    return now > expDate;
  }

  // Security methods
  toSecureObject() {
    return {
      _id: this._id,
      type: this.type,
      isDefault: this.isDefault,
      card: this.card,
      bankAccount: this.bankAccount,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      displayName: this.getDisplayName(),
      isExpired: this.isExpired(),
    };
  }
}
