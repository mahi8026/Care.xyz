/**
 * Pricing calculation utilities for the Care.xyz platform
 */

// Pricing configuration
export const PRICING_CONFIG = {
  SERVICE_FEE_RATE: 0.05, // 5% service fee
  TAX_RATE: 0.08, // 8% tax rate
  CURRENCY: "usd",
  MIN_BOOKING_AMOUNT: 10, // Minimum booking amount in dollars
};

/**
 * Calculate comprehensive pricing breakdown for a booking
 * @param {number} duration - Duration in hours
 * @param {number} hourlyRate - Hourly rate for the service
 * @param {Object} options - Additional pricing options
 * @returns {Object} Pricing breakdown
 */
export function calculateBookingPricing(duration, hourlyRate, options = {}) {
  const {
    serviceFeeRate = PRICING_CONFIG.SERVICE_FEE_RATE,
    taxRate = PRICING_CONFIG.TAX_RATE,
    currency = PRICING_CONFIG.CURRENCY,
    discountAmount = 0,
    promoCodeDiscount = 0,
  } = options;

  // Base calculations
  const subtotal = duration * hourlyRate;
  const serviceFee = subtotal * serviceFeeRate;
  const discountTotal = discountAmount + promoCodeDiscount;
  const discountedSubtotal = Math.max(0, subtotal + serviceFee - discountTotal);
  const taxes = discountedSubtotal * taxRate;
  const total = discountedSubtotal + taxes;

  // Ensure minimum booking amount
  const finalTotal = Math.max(total, PRICING_CONFIG.MIN_BOOKING_AMOUNT);

  return {
    baseRate: hourlyRate,
    duration,
    subtotal: parseFloat(subtotal.toFixed(2)),
    serviceFee: parseFloat(serviceFee.toFixed(2)),
    discountAmount: parseFloat(discountAmount.toFixed(2)),
    promoCodeDiscount: parseFloat(promoCodeDiscount.toFixed(2)),
    totalDiscount: parseFloat(discountTotal.toFixed(2)),
    discountedSubtotal: parseFloat(discountedSubtotal.toFixed(2)),
    taxes: parseFloat(taxes.toFixed(2)),
    total: parseFloat(finalTotal.toFixed(2)),
    currency,
    breakdown: {
      serviceFeeRate,
      taxRate,
      effectiveHourlyRate: parseFloat((finalTotal / duration).toFixed(2)),
    },
  };
}

/**
 * Format currency amount for display
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code
 * @param {Object} options - Formatting options
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount, currency = "usd", options = {}) {
  const {
    locale = "en-US",
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
  } = options;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(amount);
}

/**
 * Convert amount to Stripe format (cents)
 * @param {number} amount - Amount in dollars
 * @returns {number} Amount in cents
 */
export function toStripeCents(amount) {
  return Math.round(amount * 100);
}

/**
 * Convert amount from Stripe format (cents) to dollars
 * @param {number} cents - Amount in cents
 * @returns {number} Amount in dollars
 */
export function fromStripeCents(cents) {
  return parseFloat((cents / 100).toFixed(2));
}

/**
 * Calculate refund amount based on cancellation timing
 * @param {number} totalAmount - Original booking total
 * @param {Date} bookingDate - Scheduled booking date
 * @param {Date} cancellationDate - Cancellation date
 * @returns {Object} Refund calculation
 */
export function calculateRefundAmount(
  totalAmount,
  bookingDate,
  cancellationDate = new Date()
) {
  const hoursUntilBooking = (bookingDate - cancellationDate) / (1000 * 60 * 60);

  let refundRate = 0;
  let refundPolicy = "";

  if (hoursUntilBooking >= 24) {
    refundRate = 1.0; // 100% refund
    refundPolicy = "Full refund (24+ hours notice)";
  } else if (hoursUntilBooking >= 12) {
    refundRate = 0.75; // 75% refund
    refundPolicy = "75% refund (12-24 hours notice)";
  } else if (hoursUntilBooking >= 2) {
    refundRate = 0.5; // 50% refund
    refundPolicy = "50% refund (2-12 hours notice)";
  } else {
    refundRate = 0; // No refund
    refundPolicy = "No refund (less than 2 hours notice)";
  }

  const refundAmount = parseFloat((totalAmount * refundRate).toFixed(2));
  const cancellationFee = parseFloat((totalAmount - refundAmount).toFixed(2));

  return {
    originalAmount: totalAmount,
    refundRate,
    refundAmount,
    cancellationFee,
    refundPolicy,
    hoursUntilBooking: Math.max(0, hoursUntilBooking),
  };
}

/**
 * Validate pricing data
 * @param {Object} pricing - Pricing object to validate
 * @returns {Object} Validation result
 */
export function validatePricing(pricing) {
  const errors = [];
  const warnings = [];

  // Required fields
  const requiredFields = ["baseRate", "duration", "subtotal", "total"];
  requiredFields.forEach((field) => {
    if (typeof pricing[field] !== "number" || pricing[field] < 0) {
      errors.push(`Invalid ${field}: must be a positive number`);
    }
  });

  // Logical validations
  if (pricing.duration && pricing.baseRate) {
    const expectedSubtotal = pricing.duration * pricing.baseRate;
    if (Math.abs(pricing.subtotal - expectedSubtotal) > 0.01) {
      errors.push("Subtotal does not match duration × base rate");
    }
  }

  if (pricing.total < PRICING_CONFIG.MIN_BOOKING_AMOUNT) {
    warnings.push(
      `Total amount is below minimum booking amount of ${formatCurrency(
        PRICING_CONFIG.MIN_BOOKING_AMOUNT
      )}`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Apply promo code discount
 * @param {Object} pricing - Current pricing
 * @param {Object} promoCode - Promo code details
 * @returns {Object} Updated pricing with discount applied
 */
export function applyPromoCode(pricing, promoCode) {
  if (!promoCode || !promoCode.isValid) {
    return pricing;
  }

  let discountAmount = 0;

  switch (promoCode.type) {
    case "percentage":
      discountAmount = pricing.subtotal * (promoCode.value / 100);
      break;
    case "fixed":
      discountAmount = promoCode.value;
      break;
    case "first_booking":
      if (promoCode.isFirstBooking) {
        discountAmount = Math.min(pricing.subtotal * 0.2, 50); // 20% off, max $50
      }
      break;
    default:
      break;
  }

  // Apply maximum discount limit
  if (promoCode.maxDiscount) {
    discountAmount = Math.min(discountAmount, promoCode.maxDiscount);
  }

  // Recalculate pricing with discount
  return calculateBookingPricing(pricing.duration, pricing.baseRate, {
    promoCodeDiscount: discountAmount,
  });
}

export default {
  calculateBookingPricing,
  formatCurrency,
  toStripeCents,
  fromStripeCents,
  calculateRefundAmount,
  validatePricing,
  applyPromoCode,
  PRICING_CONFIG,
};
