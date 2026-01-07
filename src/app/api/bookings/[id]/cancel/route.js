import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route.js";
import { Booking } from "../../../../../lib/models/Booking.js";
import { refundProcessor } from "../../../../../lib/refund-processor.js";
import { PaymentTransactionLogger } from "../../../../../lib/payment-transaction-logger.js";

export async function POST(request, { params }) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookingId = params.id;
    const { reason, confirmCancellation } = await request.json();

    // Validate input
    if (!confirmCancellation) {
      return NextResponse.json(
        { error: "Cancellation confirmation is required" },
        { status: 400 }
      );
    }

    // Fetch booking details
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Verify booking belongs to the authenticated user
    if (booking.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized access to booking" },
        { status: 403 }
      );
    }

    // Check if booking can be cancelled
    if (!booking.canBeCanceled()) {
      return NextResponse.json(
        {
          error: `Booking cannot be cancelled. Current status: ${booking.status}`,
        },
        { status: 400 }
      );
    }

    // Calculate refund amount before processing
    const refundCalculation = refundProcessor.calculateRefundAmount(booking);

    // Process cancellation and refund
    const cancellationResult =
      await refundProcessor.processBookingCancellationRefund(
        bookingId,
        reason || "cancelled_by_customer"
      );

    // Log successful cancellation
    await PaymentTransactionLogger.logTransaction({
      type: "booking_cancelled_by_user",
      bookingId: booking._id.toString(),
      userId: session.user.id,
      reason: reason || "cancelled_by_customer",
      refundAmount: cancellationResult.refundAmount,
      refundType: cancellationResult.refundType,
    });

    return NextResponse.json({
      success: true,
      message: "Booking cancelled successfully",
      booking: cancellationResult.booking,
      refund: {
        amount: cancellationResult.refundAmount,
        type: cancellationResult.refundType,
        reason: cancellationResult.reason,
        refundId: cancellationResult.refund?.id,
      },
      refundCalculation: {
        originalAmount: booking.paidAmount || booking.totalCost,
        refundAmount: refundCalculation.refundAmount,
        refundType: refundCalculation.type,
        hoursUntilService: refundCalculation.hoursUntilService,
        policy: refundCalculation.policy,
      },
    });
  } catch (error) {
    console.error("Error cancelling booking:", error);

    // Log cancellation failure
    await PaymentTransactionLogger.logTransaction({
      type: "booking_cancellation_failed",
      bookingId: params.id,
      userId: session?.user?.id,
      error: error.message,
      reason: reason || "cancelled_by_customer",
    });

    return NextResponse.json(
      { error: error.message || "Failed to cancel booking" },
      { status: 500 }
    );
  }
}

// GET endpoint to preview cancellation and refund calculation
export async function GET(request, { params }) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookingId = params.id;

    // Fetch booking details
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Verify booking belongs to the authenticated user
    if (booking.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized access to booking" },
        { status: 403 }
      );
    }

    // Check if booking can be cancelled
    const canCancel = booking.canBeCanceled();

    // Calculate potential refund
    const refundCalculation = refundProcessor.calculateRefundAmount(booking);

    // Get cancellation policy
    const cancellationPolicy = refundProcessor.getCancellationPolicy();

    return NextResponse.json({
      success: true,
      booking: booking.toSecureObject(),
      canCancel,
      refundCalculation: {
        originalAmount: booking.paidAmount || booking.totalCost,
        refundAmount: refundCalculation.refundAmount,
        refundType: refundCalculation.type,
        reason: refundCalculation.reason,
        hoursUntilService: refundCalculation.hoursUntilService,
        policy: refundCalculation.policy,
      },
      cancellationPolicy: {
        description: cancellationPolicy.description,
        fullRefundHours: cancellationPolicy.fullRefundHours,
        partialRefundHours: cancellationPolicy.partialRefundHours,
        partialRefundPercentage: cancellationPolicy.partialRefundPercentage,
      },
    });
  } catch (error) {
    console.error("Error getting cancellation preview:", error);
    return NextResponse.json(
      { error: "Failed to get cancellation information" },
      { status: 500 }
    );
  }
}
