import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import {
  paymentProcessor,
  PaymentProcessingError,
} from "@/lib/payment-processor";

export async function POST(request) {
  try {
    // Get user session
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { action, ...data } = await request.json();

    switch (action) {
      case "create_intent":
        return await handleCreatePaymentIntent(data, session);

      case "confirm_payment":
        return await handleConfirmPayment(data, session);

      case "retry_payment":
        return await handleRetryPayment(data, session);

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Payment API error:", error);

    if (error instanceof PaymentProcessingError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          details: error.toJSON(),
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Internal server error",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}

async function handleCreatePaymentIntent(data, session) {
  const { bookingData } = data;

  if (!bookingData) {
    return NextResponse.json(
      { error: "Booking data is required" },
      { status: 400 }
    );
  }

  const result = await paymentProcessor.createPaymentIntent(
    bookingData,
    session
  );

  return NextResponse.json({
    success: true,
    ...result,
  });
}

async function handleConfirmPayment(data, session) {
  const { paymentIntentId, paymentMethodId, bookingData } = data;

  if (!paymentIntentId || !paymentMethodId || !bookingData) {
    return NextResponse.json(
      {
        error:
          "Payment intent ID, payment method ID, and booking data are required",
      },
      { status: 400 }
    );
  }

  const result = await paymentProcessor.processPaymentConfirmation(
    paymentIntentId,
    paymentMethodId,
    bookingData,
    session
  );

  return NextResponse.json({
    success: true,
    ...result,
  });
}

async function handleRetryPayment(data, session) {
  const { paymentIntentId, newPaymentMethodId } = data;

  if (!paymentIntentId || !newPaymentMethodId) {
    return NextResponse.json(
      { error: "Payment intent ID and new payment method ID are required" },
      { status: 400 }
    );
  }

  const result = await paymentProcessor.retryPayment(
    paymentIntentId,
    newPaymentMethodId,
    session
  );

  return NextResponse.json({
    success: true,
    paymentIntent: result,
  });
}

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const paymentIntentId = searchParams.get("payment_intent_id");

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: "Payment intent ID required" },
        { status: 400 }
      );
    }

    // Use the payment processor to safely retrieve payment intent
    const stripe = paymentProcessor.stripe;
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    // Verify ownership
    if (
      paymentIntent.metadata.userId !== (session.user.id || session.user.email)
    ) {
      return NextResponse.json(
        { error: "Unauthorized access" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      status: paymentIntent.status,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
      metadata: paymentIntent.metadata,
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error("Payment intent retrieval error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve payment intent" },
      { status: 500 }
    );
  }
}
