import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { MongoClient } from "mongodb";

export async function GET() {
  try {
    const session = await getServerSession();

    // Check if user is authenticated and is admin
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check admin privileges (same logic as admin page)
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
      // Get total users count
      const totalUsers = await db.collection("users").countDocuments();

      // Get total bookings count
      const totalBookings = await db.collection("bookings").countDocuments();

      // Get active bookings (Pending and Confirmed)
      const activeBookings = await db.collection("bookings").countDocuments({
        status: { $in: ["Pending", "Confirmed"] },
      });

      // Calculate total revenue from completed bookings
      const revenueResult = await db
        .collection("bookings")
        .aggregate([
          { $match: { status: "Completed" } },
          { $group: { _id: null, total: { $sum: "$totalCost" } } },
        ])
        .toArray();
      const totalRevenue = revenueResult[0]?.total || 0;

      // Get recent activity stats
      const today = new Date();
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

      const newUsersThisWeek = await db.collection("users").countDocuments({
        createdAt: { $gte: lastWeek },
      });

      const newBookingsThisWeek = await db
        .collection("bookings")
        .countDocuments({
          createdAt: { $gte: lastWeek },
        });

      return NextResponse.json({
        totalUsers,
        totalBookings,
        totalRevenue,
        activeBookings,
        newUsersThisWeek,
        newBookingsThisWeek,
      });
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
