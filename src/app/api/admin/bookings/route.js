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
      const status = searchParams.get("status");
      const search = searchParams.get("search") || "";

      // Build query
      let query = {};

      if (status && status !== "all") {
        query.status = status;
      }

      if (search) {
        query = {
          ...query,
          $or: [
            { serviceName: { $regex: search, $options: "i" } },
            { "location.area": { $regex: search, $options: "i" } },
            { "location.city": { $regex: search, $options: "i" } },
          ],
        };
      }

      // Get bookings with user information using lookup
      const bookings = await db
        .collection("bookings")
        .aggregate([
          { $match: query },
          {
            $lookup: {
              from: "users",
              localField: "userId",
              foreignField: "_id",
              as: "user",
              pipeline: [{ $project: { name: 1, email: 1, contact: 1 } }],
            },
          },
          { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
          { $sort: { createdAt: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
        ])
        .toArray();

      // Get total count for pagination
      const totalBookings = await db
        .collection("bookings")
        .countDocuments(query);
      const totalPages = Math.ceil(totalBookings / limit);

      return NextResponse.json({
        bookings,
        pagination: {
          currentPage: page,
          totalPages,
          totalBookings,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      });
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error("Error fetching bookings:", error);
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

    const { bookingId, status, notes } = await request.json();

    if (!bookingId || !status) {
      return NextResponse.json(
        { error: "Booking ID and status are required" },
        { status: 400 }
      );
    }

    // Validate status
    const validStatuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const db = client.db(process.env.MONGODB_NAME);

    try {
      const updateData = {
        status,
        updatedAt: new Date(),
      };

      if (notes) {
        updateData.adminNotes = notes;
      }

      const result = await db
        .collection("bookings")
        .findOneAndUpdate(
          { _id: new ObjectId(bookingId) },
          { $set: updateData },
          { returnDocument: "after" }
        );

      if (!result.value) {
        return NextResponse.json(
          { error: "Booking not found" },
          { status: 404 }
        );
      }

      // Get user information for the updated booking
      const bookingWithUser = await db
        .collection("bookings")
        .aggregate([
          { $match: { _id: new ObjectId(bookingId) } },
          {
            $lookup: {
              from: "users",
              localField: "userId",
              foreignField: "_id",
              as: "user",
              pipeline: [{ $project: { name: 1, email: 1, contact: 1 } }],
            },
          },
          { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
        ])
        .toArray();

      return NextResponse.json({ booking: bookingWithUser[0] });
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error("Error updating booking:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
