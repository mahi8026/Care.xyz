import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { paymentStatusManager } from "@/lib/payment-status-manager";
import { Payment } from "@/lib/models/Payment";

/**
 * GET /api/payments/status/stream
 * Server-Sent Events endpoint for real-time payment status updates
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

    // Verify user has access to this payment
    const payment = await Payment.findByStripePaymentIntentId(paymentIntentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (
      payment.userId !== session.user.id &&
      payment.userId !== session.user.email
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Create SSE stream
    const stream = new ReadableStream({
      start(controller) {
        // Send initial status
        const initialData = {
          type: "initial",
          paymentId: payment._id,
          status: payment.status,
          timestamp: new Date().toISOString(),
        };

        controller.enqueue(`data: ${JSON.stringify(initialData)}\n\n`);

        // Register callback for status updates
        const statusCallback = (statusData) => {
          const eventData = {
            type: "status_update",
            ...statusData,
            timestamp: new Date().toISOString(),
          };

          try {
            controller.enqueue(`data: ${JSON.stringify(eventData)}\n\n`);
          } catch (error) {
            console.error("Error sending SSE data:", error);
          }
        };

        paymentStatusManager.registerStatusCallback(
          paymentIntentId,
          statusCallback
        );

        // Send heartbeat every 30 seconds
        const heartbeatInterval = setInterval(() => {
          try {
            controller.enqueue(
              `data: ${JSON.stringify({
                type: "heartbeat",
                timestamp: new Date().toISOString(),
              })}\n\n`
            );
          } catch (error) {
            console.error("Error sending heartbeat:", error);
            clearInterval(heartbeatInterval);
          }
        }, 30000);

        // Cleanup on close
        const cleanup = () => {
          clearInterval(heartbeatInterval);
          paymentStatusManager.unregisterStatusCallback(
            paymentIntentId,
            statusCallback
          );
        };

        // Handle client disconnect
        request.signal?.addEventListener("abort", cleanup);

        // Auto-cleanup after 10 minutes
        setTimeout(() => {
          cleanup();
          try {
            controller.close();
          } catch (error) {
            console.error("Error closing SSE stream:", error);
          }
        }, 10 * 60 * 1000);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Cache-Control",
      },
    });
  } catch (error) {
    console.error("Error creating SSE stream:", error);
    return NextResponse.json(
      { error: "Failed to create status stream" },
      { status: 500 }
    );
  }
}
