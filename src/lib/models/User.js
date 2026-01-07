import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

const client = new MongoClient(process.env.MONGODB_URI);

export class User {
  constructor(data) {
    this._id = data._id || new ObjectId();
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
    this.nid = data.nid;
    this.contact = data.contact;
    this.isActive = data.isActive !== undefined ? data.isActive : true;
    this.role = data.role || "user"; // user, admin
    this.emailVerified = data.emailVerified || false;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.lastLoginAt = data.lastLoginAt;
  }

  static async create(userData) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      // Hash password before saving
      if (userData.password) {
        userData.password = await bcrypt.hash(userData.password, 12);
      }

      const user = new User(userData);
      const result = await db.collection("users").insertOne(user);

      return { ...user, _id: result.insertedId };
    } catch (error) {
      console.error("Error creating user:", error);
      throw new Error("Failed to create user");
    } finally {
      await client.close();
    }
  }

  static async findById(userId) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const user = await db.collection("users").findOne({
        _id: new ObjectId(userId),
      });

      return user ? new User(user) : null;
    } catch (error) {
      console.error("Error finding user:", error);
      throw new Error("Failed to find user");
    } finally {
      await client.close();
    }
  }

  static async findByEmail(email) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const user = await db.collection("users").findOne({ email });
      return user ? new User(user) : null;
    } catch (error) {
      console.error("Error finding user by email:", error);
      throw new Error("Failed to find user");
    } finally {
      await client.close();
    }
  }
}
  static async findAll(query = {}, options = {}) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      const { limit = 10, skip = 0, sort = { createdAt: -1 } } = options;

      const users = await db
        .collection("users")
        .find(query)
        .sort(sort)
        .limit(limit)
        .skip(skip)
        .toArray();

      return users.map((user) => new User(user));
    } catch (error) {
      console.error("Error finding users:", error);
      throw new Error("Failed to find users");
    } finally {
      await client.close();
    }
  }

  static async countDocuments(query = {}) {
    try {
      await client.connect();
      const db = client.db(process.env.MONGODB_NAME);

      return await db.collection("users").countDocuments(query);
    } catch (error) {
      console.error("Error counting users:", error);
      throw new Error("Failed to count users");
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

      // Hash password if being updated
      if (updateData.password) {
        updatedData.password = await bcrypt.hash(updateData.password, 12);
      }

      const result = await db
        .collection("users")
        .updateOne({ _id: this._id }, { $set: updatedData });

      if (result.modifiedCount === 1) {
        Object.assign(this, updatedData);
        return this;
      }

      throw new Error("User not found or not updated");
    } catch (error) {
      console.error("Error updating user:", error);
      throw new Error("Failed to update user");
    } finally {
      await client.close();
    }
  }

  async verifyPassword(password) {
    return await bcrypt.compare(password, this.password);
  }

  toSecureObject() {
    return {
      _id: this._id,
      name: this.name,
      email: this.email,
      nid: this.nid,
      contact: this.contact,
      isActive: this.isActive,
      role: this.role,
      emailVerified: this.emailVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      lastLoginAt: this.lastLoginAt,
    };
  }
}

export default User;