import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import BookingConfirmationService from "@/lib/booking-confirmation-service";
import { Booking } from "@/lib/models/Booking";

/**
 * GET /api/admin/bookings/confirmation
 * Get booking confirmation statistics and failed confirmations
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const includeFailures = searchParams.get("include_failures") === "true";

    // Get confirmation statistics
    const stats = await BookingConfirmationService.getConfirmationStats();

    const response = {
      success: true,
      data: {
        stats,
      },
    };

    // Include failed confirmations if requested
    if (includeFailures) {
      const failedConfirmations = await Booking.find({
        status: "confirmation_failed",
        paymentStatus: "paid",
      })
        .sort({ confirmationFailedAt: -1 })
        .limit(50)
        .select({
          _id: 1,
          serviceName: 1,
          userEmail: 1,
          totalCost: 1,
          scheduledDate: 1,
          confirmationFailureReason: 1,
          confirmationFailedAt: 1,
          paymentIntentId: 1,
        });

      response.data.failedConfirmations = failedConfirmations;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error getting booking confirmation data:", error);
    return NextResponse.json(
      { error: "Failed to get booking confirmation data" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/bookings/confirmation
 * Retry booking confirmation for failed confirmations
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { bookingId, action } = body;

    if (!bookingId) {
      return NextResponse.json(
        { error: "Booking ID is required" },
        { status: 400 }
      );
    }

    let result;

    switch (action) {
      case "retry_confirmation":
        result = await BookingConfirmationService.retryBookingConfirmation(
          bookingId,
          session.user.id || session.user.email
        );
        break;

      case "manual_confirm":
        // Manually confirm booking without going through payment validation
        const booking = await Booking.findById(bookingId);
        if (!booking) {
          return NextResponse.json(
            { error: "Booking not found" },
            { status: 404 }
          );
        }

        await booking.update({
          status: "confirmed",
          confirmedAt: new Date(),
          manuallyConfirmedBy: session.user.id || session.user.email,
          manuallyConfirmedAt: new Date(),
        });

        result = {
          success: true,
          booking: booking.toSecureObject(),
          message: "Booking manually confirmed",
        };
        break;

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error handling booking confirmation action:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to handle booking confirmation action",
      },
      { status: 500 }
    );
  }
}
