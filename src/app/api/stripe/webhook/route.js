import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";
import { Booking } from "@/lib/models/Booking";
import { Payment } from "@/lib/models/Payment";
import { PaymentTransactionLogger } from "@/lib/payment-transaction-logger";
import { paymentStatusManager } from "@/lib/payment-status-manager";

export async function POST(request) {
  const body = await request.text();
  const signature = headers().get("stripe-signature");

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return NextResponse.json(
      { error: "Webhook signature verification failed" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await handlePaymentSuccess(event.data.object);
        break;

      case "payment_intent.payment_failed":
        await handlePaymentFailure(event.data.object);
        break;

      case "payment_intent.canceled":
        await handlePaymentCancellation(event.data.object);
        break;

      case "payment_intent.requires_action":
        await handlePaymentRequiresAction(event.data.object);
        break;

      case "payment_method.attached":
        await handlePaymentMethodAttached(event.data.object);
        break;

      case "charge.dispute.created":
        await handleChargeDispute(event.data.object);
        break;

      case "refund.created":
        await handleRefundCreated(event.data.object);
        break;

      case "refund.updated":
        await handleRefundUpdated(event.data.object);
        break;

      case "invoice.payment_succeeded":
        await handleInvoicePaymentSucceeded(event.data.object);
        break;

      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);

    // Log webhook processing error
    await PaymentTransactionLogger.logTransaction({
      type: "webhook_processing_error",
      eventType: event.type,
      eventId: event.id,
      error: error.message,
    });

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

async function handlePaymentSuccess(paymentIntent) {
  const { id, amount, currency, metadata, payment_method } = paymentIntent;

  try {
    // Use payment status manager for comprehensive handling
    await paymentStatusManager.updatePaymentStatus(id, "succeeded", {
      amount: amount / 100,
      currency,
      paymentMethod: await extractPaymentMethodInfo(payment_method),
      metadata,
    });

    console.log(`Payment succeeded: ${id}`);
  } catch (error) {
    console.error(`Error handling payment success for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "payment_success_handling_error",
      paymentIntentId: id,
      error: error.message,
    });
  }
}

async function handlePaymentFailure(paymentIntent) {
  const { id, last_payment_error, metadata } = paymentIntent;

  try {
    // Use payment status manager for comprehensive handling
    await paymentStatusManager.updatePaymentStatus(id, "failed", {
      failureReason: last_payment_error?.message || "Payment failed",
      failureCode: last_payment_error?.code,
      failureType: last_payment_error?.type,
      metadata: {
        ...metadata,
        failureReason: last_payment_error?.message || "Payment failed",
        failureCode: last_payment_error?.code,
        failureType: last_payment_error?.type,
      },
    });

    console.log(`Payment failed: ${id} - ${last_payment_error?.message}`);
  } catch (error) {
    console.error(`Error handling payment failure for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "payment_failure_handling_error",
      paymentIntentId: id,
      error: error.message,
    });
  }
}

async function handlePaymentCancellation(paymentIntent) {
  const { id, metadata } = paymentIntent;

  try {
    // Use payment status manager for comprehensive handling
    await paymentStatusManager.updatePaymentStatus(id, "canceled", {
      canceledAt: new Date(),
    });

    console.log(`Payment canceled: ${id}`);
  } catch (error) {
    console.error(`Error handling payment cancellation for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "payment_cancellation_handling_error",
      paymentIntentId: id,
      error: error.message,
    });
  }
}

async function handlePaymentRequiresAction(paymentIntent) {
  const { id, metadata, next_action } = paymentIntent;

  try {
    // Use payment status manager for comprehensive handling
    await paymentStatusManager.updatePaymentStatus(id, "requires_action", {
      nextAction: next_action?.type,
      actionRequired: true,
    });

    console.log(`Payment requires action: ${id} - ${next_action?.type}`);
  } catch (error) {
    console.error(`Error handling payment requires action for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "payment_requires_action_handling_error",
      paymentIntentId: id,
      error: error.message,
    });
  }
}

async function handlePaymentMethodAttached(paymentMethod) {
  const { id, customer, card, type } = paymentMethod;

  try {
    // Log payment method attachment for security monitoring
    await PaymentTransactionLogger.logPaymentMethodAttached({
      paymentMethodId: id,
      customerId: customer,
      paymentMethodType: type,
      cardBrand: card?.brand,
      cardLast4: card?.last4,
    });

    console.log(`Payment method attached: ${id} - ${type}`);
  } catch (error) {
    console.error(`Error handling payment method attachment for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "payment_method_attachment_handling_error",
      paymentMethodId: id,
      error: error.message,
    });
  }
}

async function handleChargeDispute(dispute) {
  const { id, charge, reason, status, amount } = dispute;

  try {
    // Use payment status manager for comprehensive handling
    await paymentStatusManager.updatePaymentStatus(
      charge.payment_intent,
      "disputed",
      {
        disputeId: id,
        disputeReason: reason,
        disputeStatus: status,
        disputeAmount: amount / 100,
      }
    );

    console.log(`Charge dispute created: ${id} - ${reason}`);
  } catch (error) {
    console.error(`Error handling charge dispute for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "charge_dispute_handling_error",
      disputeId: id,
      error: error.message,
    });
  }
}

async function handleRefundCreated(refund) {
  const { id, payment_intent, amount, currency, reason, status } = refund;

  try {
    // Find the payment associated with this refund
    const payment = await Payment.findByStripePaymentIntentId(payment_intent);

    if (payment) {
      // Add refund to payment record
      await payment.addRefund({
        id,
        amount: amount / 100,
        currency,
        reason,
        status,
      });

      // Update payment status based on refund amount
      const totalRefunded =
        payment.refunds.reduce((sum, r) => sum + r.amount, 0) + amount / 100;
      const newStatus =
        totalRefunded >= payment.amount ? "refunded" : "partially_refunded";

      await paymentStatusManager.updatePaymentStatus(
        payment_intent,
        newStatus,
        {
          refundId: id,
          refundAmount: amount / 100,
          totalRefunded,
        }
      );
    }

    // Log refund creation
    await PaymentTransactionLogger.logTransaction({
      type: "refund_created_webhook",
      refundId: id,
      paymentIntentId: payment_intent,
      amount: amount / 100,
      currency,
      reason,
      status,
    });

    console.log(`Refund created: ${id} - $${amount / 100}`);
  } catch (error) {
    console.error(`Error handling refund creation for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "refund_creation_handling_error",
      refundId: id,
      error: error.message,
    });
  }
}

async function handleRefundUpdated(refund) {
  const { id, payment_intent, status } = refund;

  try {
    // Log refund status update
    await PaymentTransactionLogger.logTransaction({
      type: "refund_updated_webhook",
      refundId: id,
      paymentIntentId: payment_intent,
      newStatus: status,
    });

    console.log(`Refund updated: ${id} - status: ${status}`);
  } catch (error) {
    console.error(`Error handling refund update for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "refund_update_handling_error",
      refundId: id,
      error: error.message,
    });
  }
}

async function handleInvoicePaymentSucceeded(invoice) {
  const { id, customer, amount_paid, currency, subscription } = invoice;

  try {
    // Log invoice payment success
    await PaymentTransactionLogger.logTransaction({
      type: "invoice_payment_succeeded_webhook",
      invoiceId: id,
      customerId: customer,
      amountPaid: amount_paid / 100,
      currency,
      subscriptionId: subscription,
    });

    console.log(`Invoice payment succeeded: ${id} - $${amount_paid / 100}`);
  } catch (error) {
    console.error(`Error handling invoice payment success for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "invoice_payment_success_handling_error",
      invoiceId: id,
      error: error.message,
    });
  }
}

async function handleInvoicePaymentFailed(invoice) {
  const { id, customer, amount_due, currency, subscription } = invoice;

  try {
    // Log invoice payment failure
    await PaymentTransactionLogger.logTransaction({
      type: "invoice_payment_failed_webhook",
      invoiceId: id,
      customerId: customer,
      amountDue: amount_due / 100,
      currency,
      subscriptionId: subscription,
    });

    console.log(`Invoice payment failed: ${id} - $${amount_due / 100}`);
  } catch (error) {
    console.error(`Error handling invoice payment failure for ${id}:`, error);

    await PaymentTransactionLogger.logTransaction({
      type: "invoice_payment_failure_handling_error",
      invoiceId: id,
      error: error.message,
    });
  }
}

async function extractPaymentMethodInfo(paymentMethodId) {
  try {
    if (!paymentMethodId) {
      return null;
    }

    // Retrieve full payment method details from Stripe
    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

    return {
      id: paymentMethod.id,
      type: paymentMethod.type,
      card: paymentMethod.card
        ? {
            brand: paymentMethod.card.brand,
            last4: paymentMethod.card.last4,
            exp_month: paymentMethod.card.exp_month,
            exp_year: paymentMethod.card.exp_year,
            funding: paymentMethod.card.funding,
            country: paymentMethod.card.country,
          }
        : null,
      billing_details: paymentMethod.billing_details,
    };
  } catch (error) {
    console.error("Error extracting payment method info:", error);
    // Return simplified version as fallback
    return {
      id: paymentMethodId,
      type: "card", // Default assumption
    };
  }
}
