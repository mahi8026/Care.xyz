import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { paymentStatusManager } from "@/lib/payment-status-manager";
import { Payment } from "@/lib/models/Payment";

/**
 * GET /api/payments/status
 * Get payment status for a specific payment intent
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

    // Get real-time payment status
    const statusResult = await paymentStatusManager.getPaymentStatus(
      paymentIntentId
    );

    // Verify user has access to this payment
    if (
      statusResult.payment.userId !== session.user.id &&
      statusResult.payment.userId !== session.user.email
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      data: statusResult,
    });
  } catch (error) {
    console.error("Error getting payment status:", error);
    return NextResponse.json(
      { error: "Failed to get payment status" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/payments/status
 * Update payment status (admin only)
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { paymentIntentId, status, additionalData } = body;

    if (!paymentIntentId || !status) {
      return NextResponse.json(
        { error: "Payment intent ID and status are required" },
        { status: 400 }
      );
    }

    // Update payment status
    const result = await paymentStatusManager.updatePaymentStatus(
      paymentIntentId,
      status,
      additionalData || {}
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error updating payment status:", error);
    return NextResponse.json(
      { error: "Failed to update payment status" },
      { status: 500 }
    );
  }
}
