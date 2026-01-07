import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { MongoClient, ObjectId } from "mongodb";

export async function GET(request) {
  try {
    const session = await getServerSession();

    // Check if user is authenticated and is admin
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check admin privileges
    const adminEmails = [
      "admin@care.xyz",
      "mahimrahman07@gmail.com",
      "narutominato14@gmail.com",
    ];
    if (!adminEmails.includes(session.user.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const db = client.db(process.env.MONGODB_NAME);

    try {
      const { searchParams } = new URL(request.url);
      const page = parseInt(searchParams.get("page")) || 1;
      const limit = parseInt(searchParams.get("limit")) || 10;
      const search = searchParams.get("search") || "";

      // Build search query
      let query = {};
      if (search) {
        query = {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { nid: { $regex: search, $options: "i" } },
          ],
        };
      }

      // Get users with pagination
      const users = await db
        .collection("users")
        .find(query, { projection: { password: 0 } }) // Exclude password field
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .toArray();

      // Get total count for pagination
      const totalUsers = await db.collection("users").countDocuments(query);
      const totalPages = Math.ceil(totalUsers / limit);

      return NextResponse.json({
        users,
        pagination: {
          currentPage: page,
          totalPages,
          totalUsers,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      });
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
export async function PUT(request) {
  try {
    const session = await getServerSession();

    // Check if user is authenticated and is admin
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check admin privileges
    const adminEmails = [
      "admin@care.xyz",
      "mahimrahman07@gmail.com",
      "narutominato14@gmail.com",
    ];
    if (!adminEmails.includes(session.user.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { userId, updates } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const db = client.db(process.env.MONGODB_NAME);

    try {
      // Update user (excluding sensitive fields)
      const allowedUpdates = ["name", "email", "contact", "isActive"];
      const filteredUpdates = {};

      Object.keys(updates).forEach((key) => {
        if (allowedUpdates.includes(key)) {
          filteredUpdates[key] = updates[key];
        }
      });

      filteredUpdates.updatedAt = new Date();

      const result = await db
        .collection("users")
        .findOneAndUpdate(
          { _id: new ObjectId(userId) },
          { $set: filteredUpdates },
          { returnDocument: "after", projection: { password: 0 } }
        );

      if (!result.value) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      return NextResponse.json({ user: result.value });
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
