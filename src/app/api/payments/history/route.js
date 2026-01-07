import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route.js";
import { Payment } from "../../../../lib/models/Payment.js";
import { Booking } from "../../../../lib/models/Booking.js";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

export async function GET(request) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const status = searchParams.get("status") || "all";
    const dateRange = searchParams.get("dateRange") || "all";
    const sortBy = searchParams.get("sortBy") || "date_desc";

    // Build query filters
    const query = { userId: session.user.id };

    // Status filter
    if (status !== "all") {
      query.status = status;
    }

    // Date range filter
    if (dateRange !== "all") {
      const now = new Date();
      let startDate;

      switch (dateRange) {
        case "today":
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
          );
          break;
        case "week":
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case "month":
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case "year":
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = null;
      }

      if (startDate) {
        query.createdAt = { $gte: startDate };
      }
    }

    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case "date_asc":
        sortOptions = { createdAt: 1 };
        break;
      case "amount_desc":
        sortOptions = { amount: -1 };
        break;
      case "amount_asc":
        sortOptions = { amount: 1 };
        break;
      default: // date_desc
        sortOptions = { createdAt: -1 };
    }

    // Connect to database
    await client.connect();
    const db = client.db(process.env.MONGODB_NAME);

    // Get total count for pagination
    const total = await db.collection("payments").countDocuments(query);

    // Fetch payments with pagination
    const payments = await db
      .collection("payments")
      .find(query)
      .sort(sortOptions)
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    // Fetch associated booking information for each payment
    const enrichedPayments = await Promise.all(
      payments.map(async (payment) => {
        let booking = null;
        if (payment.bookingId) {
          try {
            booking = await db.collection("bookings").findOne({
              _id: payment.bookingId,
            });
          } catch (error) {
            console.error("Error fetching booking for payment:", error);
          }
        }

        return {
          ...payment,
          serviceName: booking?.serviceName || "Care Service",
          bookingStatus: booking?.status,
          scheduledDate: booking?.scheduledDate,
        };
      })
    );

    // Calculate summary statistics
    const stats = await calculatePaymentStats(db, session.user.id);

    return NextResponse.json({
      success: true,
      payments: enrichedPayments.map((payment) => ({
        _id: payment._id,
        bookingId: payment.bookingId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        paymentMethod: payment.paymentMethod
          ? {
              type: payment.paymentMethod.type,
              last4: payment.paymentMethod.last4,
              brand: payment.paymentMethod.brand,
            }
          : null,
        refunds: payment.refunds || [],
        serviceName: payment.serviceName,
        bookingStatus: payment.bookingStatus,
        scheduledDate: payment.scheduledDate,
        createdAt: payment.createdAt,
        updatedAt: payment.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
      filters: {
        status,
        dateRange,
        sortBy,
      },
      stats,
    });
  } catch (error) {
    console.error("Error fetching payment history:", error);
    return NextResponse.json(
      { error: "Failed to fetch payment history" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

async function calculatePaymentStats(db, userId) {
  try {
    const pipeline = [
      { $match: { userId } },
      {
        $group: {
          _id: null,
          totalPayments: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          successfulPayments: {
            $sum: { $cond: [{ $eq: ["$status", "succeeded"] }, 1, 0] },
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
          },
          refundedAmount: {
            $sum: {
              $reduce: {
                input: "$refunds",
                initialValue: 0,
                in: { $add: ["$$value", "$$this.amount"] },
              },
            },
          },
        },
      },
    ];

    const result = await db
      .collection("payments")
      .aggregate(pipeline)
      .toArray();

    if (result.length === 0) {
      return {
        totalPayments: 0,
        totalAmount: 0,
        successfulPayments: 0,
        failedPayments: 0,
        refundedAmount: 0,
        successRate: 0,
      };
    }

    const stats = result[0];
    return {
      ...stats,
      successRate:
        stats.totalPayments > 0
          ? ((stats.successfulPayments / stats.totalPayments) * 100).toFixed(1)
          : 0,
    };
  } catch (error) {
    console.error("Error calculating payment stats:", error);
    return {
      totalPayments: 0,
      totalAmount: 0,
      successfulPayments: 0,
      failedPayments: 0,
      refundedAmount: 0,
      successRate: 0,
    };
  }
}
