import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { Payment } from "@/lib/models/Payment";
import { Booking } from "@/lib/models/Booking";
import { stripe } from "@/lib/stripe";
import { PaymentTransactionLogger } from "@/lib/payment-transaction-logger";

/**
 * GET /api/admin/payments/disputes
 * Get all payment disputes (admin only)
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 20;
    const status = searchParams.get("status");

    // Build query for disputed payments
    const query = {
      $or: [
        { status: "disputed" },
        { "metadata.disputeId": { $exists: true } },
      ],
    };

    if (status) {
      query["metadata.disputeStatus"] = status;
    }

    // Get disputed payments with pagination
    const skip = (page - 1) * limit;
    const payments = await Payment.find(query)
      .sort({ updatedAt: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Payment.countDocuments(query);

    // Enrich with booking and Stripe dispute data
    const enrichedDisputes = await Promise.all(
      payments.map(async (payment) => {
        const disputeData = {
          payment: payment.toSecureObject(),
          booking: null,
          stripeDispute: null,
        };

        // Get associated booking
        if (payment.bookingId) {
          try {
            const booking = await Booking.findById(payment.bookingId);
            if (booking) {
              disputeData.booking = booking.toSecureObject();
            }
          } catch (error) {
            console.error("Error fetching booking:", error);
          }
        }

        // Get Stripe dispute details
        if (payment.metadata?.disputeId) {
          try {
            const dispute = await stripe.disputes.retrieve(
              payment.metadata.disputeId
            );
            disputeData.stripeDispute = {
              id: dispute.id,
              amount: dispute.amount / 100,
              currency: dispute.currency,
              reason: dispute.reason,
              status: dispute.status,
              created: new Date(dispute.created * 1000),
              evidence_due_by: dispute.evidence_due_by
                ? new Date(dispute.evidence_due_by * 1000)
                : null,
              is_charge_refundable: dispute.is_charge_refundable,
              evidence: dispute.evidence,
            };
          } catch (error) {
            console.error("Error fetching Stripe dispute:", error);
          }
        }

        return disputeData;
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        disputes: enrichedDisputes,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Error getting payment disputes:", error);
    return NextResponse.json(
      { error: "Failed to get payment disputes" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/payments/disputes
 * Submit evidence for a payment dispute (admin only)
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { disputeId, evidence, submitEvidence = false } = body;

    if (!disputeId) {
      return NextResponse.json(
        { error: "Dispute ID is required" },
        { status: 400 }
      );
    }

    let result;

    if (submitEvidence) {
      // Submit evidence to Stripe
      result = await stripe.disputes.update(disputeId, {
        evidence: evidence,
        submit: true,
      });

      // Log evidence submission
      await PaymentTransactionLogger.logTransaction({
        type: "dispute_evidence_submitted",
        disputeId,
        submittedBy: session.user.id || session.user.email,
        evidence: Object.keys(evidence || {}),
      });
    } else {
      // Update evidence without submitting
      result = await stripe.disputes.update(disputeId, {
        evidence: evidence,
      });

      // Log evidence update
      await PaymentTransactionLogger.logTransaction({
        type: "dispute_evidence_updated",
        disputeId,
        updatedBy: session.user.id || session.user.email,
        evidence: Object.keys(evidence || {}),
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        dispute: {
          id: result.id,
          status: result.status,
          evidence: result.evidence,
          evidence_due_by: result.evidence_due_by
            ? new Date(result.evidence_due_by * 1000)
            : null,
        },
      },
    });
  } catch (error) {
    console.error("Error handling dispute evidence:", error);
    return NextResponse.json(
      { error: error.message || "Failed to handle dispute evidence" },
      { status: 500 }
    );
  }
}
