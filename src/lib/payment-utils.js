import { stripe } from "./stripe";

/**
 * Create a Stripe customer
 */
export async function createStripeCustomer(userData) {
  try {
    const customer = await stripe.customers.create({
      email: userData.email,
      name: userData.name,
      phone: userData.phone,
      metadata: {
        userId: userData.id,
      },
    });

    return customer;
  } catch (error) {
    console.error("Error creating Stripe customer:", error);
    throw new Error("Failed to create customer");
  }
}

/**
 * Retrieve a Stripe customer
 */
export async function getStripeCustomer(customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return customer;
  } catch (error) {
    console.error("Error retrieving Stripe customer:", error);
    throw new Error("Failed to retrieve customer");
  }
}

/**
 * Create a payment method for a customer
 */
export async function attachPaymentMethod(paymentMethodId, customerId) {
  try {
    const paymentMethod = await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });

    return paymentMethod;
  } catch (error) {
    console.error("Error attaching payment method:", error);
    throw new Error("Failed to attach payment method");
  }
}

/**
 * List customer payment methods
 */
export async function listCustomerPaymentMethods(customerId, type = "card") {
  try {
    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type,
    });

    return paymentMethods.data;
  } catch (error) {
    console.error("Error listing payment methods:", error);
    throw new Error("Failed to list payment methods");
  }
}

/**
 * Detach a payment method from a customer
 */
export async function detachPaymentMethod(paymentMethodId) {
  try {
    const paymentMethod = await stripe.paymentMethods.detach(paymentMethodId);
    return paymentMethod;
  } catch (error) {
    console.error("Error detaching payment method:", error);
    throw new Error("Failed to detach payment method");
  }
}

/**
 * Create a refund for a payment intent
 */
export async function createRefund(
  paymentIntentId,
  amount = null,
  reason = "requested_by_customer"
) {
  try {
    const refundData = {
      payment_intent: paymentIntentId,
      reason,
    };

    if (amount) {
      refundData.amount = Math.round(amount * 100); // Convert to cents
    }

    const refund = await stripe.refunds.create(refundData);
    return refund;
  } catch (error) {
    console.error("Error creating refund:", error);
    throw new Error("Failed to create refund");
  }
}

/**
 * Calculate booking total with taxes and fees
 */
export function calculateBookingTotal(
  baseAmount,
  taxRate = 0.08,
  serviceFee = 2.99
) {
  const subtotal = parseFloat(baseAmount);
  const taxes = subtotal * taxRate;
  const total = subtotal + taxes + serviceFee;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    taxes: Math.round(taxes * 100) / 100,
    serviceFee: Math.round(serviceFee * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

/**
 * Format amount for display
 */
export function formatCurrency(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

/**
 * Validate payment amount
 */
export function validatePaymentAmount(
  amount,
  minAmount = 0.5,
  maxAmount = 999999
) {
  const numAmount = parseFloat(amount);

  if (isNaN(numAmount)) {
    throw new Error("Invalid amount format");
  }

  if (numAmount < minAmount) {
    throw new Error(`Amount must be at least ${formatCurrency(minAmount)}`);
  }

  if (numAmount > maxAmount) {
    throw new Error(`Amount cannot exceed ${formatCurrency(maxAmount)}`);
  }

  return numAmount;
}
