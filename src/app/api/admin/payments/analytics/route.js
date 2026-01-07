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
      // Get current date and calculate periods
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        1
      );
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

      // Monthly revenue
      const monthlyRevenue = await db
        .collection("bookings")
        .aggregate([
          {
            $match: {
              status: "Completed",
              createdAt: { $gte: startOfMonth },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$totalCost" },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray();

      const lastMonthRevenue = await db
        .collection("bookings")
        .aggregate([
          {
            $match: {
              status: "Completed",
              createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$totalCost" },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray();

      // Revenue by service type
      const revenueByService = await db
        .collection("bookings")
        .aggregate([
          {
            $match: { status: "Completed" },
          },
          {
            $group: {
              _id: "$serviceName",
              revenue: { $sum: "$totalCost" },
              bookings: { $sum: 1 },
            },
          },
          {
            $sort: { revenue: -1 },
          },
        ])
        .toArray();
      // Daily revenue for the last 30 days
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const dailyRevenue = await db
        .collection("bookings")
        .aggregate([
          {
            $match: {
              status: "Completed",
              createdAt: { $gte: thirtyDaysAgo },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              revenue: { $sum: "$totalCost" },
              bookings: { $sum: 1 },
            },
          },
          {
            $sort: { _id: 1 },
          },
        ])
        .toArray();

      // Payment status distribution
      const paymentStatusDistribution = await db
        .collection("bookings")
        .aggregate([
          {
            $group: {
              _id: "$status",
              count: { $sum: 1 },
              revenue: { $sum: "$totalCost" },
            },
          },
        ])
        .toArray();

      // Calculate growth rates
      const currentMonthTotal = monthlyRevenue[0]?.total || 0;
      const lastMonthTotal = lastMonthRevenue[0]?.total || 0;
      const revenueGrowth =
        lastMonthTotal > 0
          ? ((currentMonthTotal - lastMonthTotal) / lastMonthTotal) * 100
          : 0;

      const currentMonthBookings = monthlyRevenue[0]?.count || 0;
      const lastMonthBookings = lastMonthRevenue[0]?.count || 0;
      const bookingGrowth =
        lastMonthBookings > 0
          ? ((currentMonthBookings - lastMonthBookings) / lastMonthBookings) *
            100
          : 0;

      return NextResponse.json({
        monthlyRevenue: currentMonthTotal,
        monthlyBookings: currentMonthBookings,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100,
        bookingGrowth: Math.round(bookingGrowth * 100) / 100,
        revenueByService,
        dailyRevenue,
        paymentStatusDistribution,
        averageBookingValue:
          currentMonthBookings > 0
            ? Math.round(currentMonthTotal / currentMonthBookings)
            : 0,
      });
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error("Error fetching payment analytics:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
