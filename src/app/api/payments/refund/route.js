import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { paymentStatusManager } from "@/lib/payment-status-manager";
import { Payment } from "@/lib/models/Payment";
import { Booking } from "@/lib/models/Booking";

/**
 * POST /api/payments/refund
 * Process a refund for a payment
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { paymentIntentId, amount, reason, bookingId } = body;

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: "Payment intent ID is required" },
        { status: 400 }
      );
    }

    // Find payment to verify ownership
    const payment = await Payment.findByStripePaymentIntentId(paymentIntentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    // Verify user has access to this payment (user or admin)
    const isOwner =
      payment.userId === session.user.id ||
      payment.userId === session.user.email;
    const isAdmin = session.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // For user-initiated refunds, check if booking allows cancellation
    if (!isAdmin && bookingId) {
      const booking = await Booking.findById(bookingId);
      if (booking && !booking.canBeCanceled()) {
        return NextResponse.json(
          { error: "Booking cannot be canceled at this time" },
          { status: 400 }
        );
      }

      // Calculate refund amount based on cancellation policy
      if (booking && !amount) {
        const refundAmount = booking.calculateRefundAmount();
        if (refundAmount === 0) {
          return NextResponse.json(
            { error: "No refund available based on cancellation policy" },
            { status: 400 }
          );
        }
      }
    }

    // Process refund
    const refundResult = await paymentStatusManager.processRefund(
      paymentIntentId,
      amount,
      reason || "requested_by_customer",
      {
        processedBy: session.user.id || session.user.email,
        userRole: session.user.role || "user",
        bookingId,
      }
    );

    return NextResponse.json({
      success: true,
      data: refundResult,
    });
  } catch (error) {
    console.error("Error processing refund:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process refund" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payments/refund
 * Get refund information for a payment
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const paymentIntentId = searchParams.get("payment_intent_id");

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: "Payment intent ID is required" },
        { status: 400 }
      );
    }

    // Find payment
    const payment = await Payment.findByStripePaymentIntentId(paymentIntentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    // Verify user has access to this payment
    const isOwner =
      payment.userId === session.user.id ||
      payment.userId === session.user.email;
    const isAdmin = session.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get refund information
    const refundInfo = {
      paymentId: payment._id,
      paymentAmount: payment.amount,
      currency: payment.currency,
      refunds: payment.refunds || [],
      totalRefunded:
        payment.refunds?.reduce((sum, r) => sum + r.amount, 0) || 0,
      canRefund: payment.status === "succeeded",
      refundableAmount:
        payment.amount -
        (payment.refunds?.reduce((sum, r) => sum + r.amount, 0) || 0),
    };

    // Add booking-specific refund information if applicable
    if (payment.bookingId) {
      const booking = await Booking.findById(payment.bookingId);
      if (booking) {
        refundInfo.booking = {
          id: booking._id,
          canCancel: booking.canBeCanceled(),
          isRefundable: booking.isRefundable(),
          calculatedRefundAmount: booking.calculateRefundAmount(),
          scheduledDate: booking.scheduledDate,
          status: booking.status,
        };
      }
    }

    return NextResponse.json({
      success: true,
      data: refundInfo,
    });
  } catch (error) {
    console.error("Error getting refund information:", error);
    return NextResponse.json(
      { error: "Failed to get refund information" },
      { status: 500 }
    );
  }
}
