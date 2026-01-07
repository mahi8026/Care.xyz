# Payment Status Management System

## Overview

The Payment Status Management System provides comprehensive real-time payment status tracking, automatic booking confirmation, dispute handling, and refund processing for the Care.xyz platform.

## Architecture

### Core Components

1. **PaymentStatusManager** - Central service for payment status management
2. **BookingConfirmationService** - Handles automatic booking confirmation on successful payment
3. **Enhanced Webhook Handler** - Processes Stripe webhook events
4. **Real-time Status Updates** - Server-Sent Events for live status monitoring
5. **Admin Management APIs** - Administrative tools for payment and dispute management

### Key Features

- ✅ Real-time payment status updates
- ✅ Automatic booking confirmation on successful payment
- ✅ Comprehensive webhook processing
- ✅ Payment dispute and refund handling
- ✅ Email notifications for all payment events
- ✅ Admin dashboard integration
- ✅ Error handling and recovery mechanisms

## API Endpoints

### Payment Status Management

#### GET /api/payments/status

Get current payment status for a specific payment intent.

**Parameters:**

- `payment_intent_id` (query) - Stripe payment intent ID

**Response:**

```json
{
  "success": true,
  "data": {
    "payment": {
      /* payment object */
    },
    "booking": {
      /* booking object */
    },
    "stripeStatus": "succeeded",
    "statusMatch": true,
    "lastUpdated": "2024-01-07T12:00:00Z"
  }
}
```

#### POST /api/payments/status (Admin Only)

Update payment status manually.

**Body:**

```json
{
  "paymentIntentId": "pi_test_123",
  "status": "succeeded",
  "additionalData": {
    /* optional additional data */
  }
}
```

#### GET /api/payments/status/stream

Server-Sent Events endpoint for real-time payment status updates.

**Parameters:**

- `payment_intent_id` (query) - Payment intent ID to monitor

**Events:**

- `initial` - Initial status when connection starts
- `status_update` - Real-time status changes
- `heartbeat` - Keep-alive messages

### Refund Management

#### POST /api/payments/refund

Process a refund for a payment.

**Body:**

```json
{
  "paymentIntentId": "pi_test_123",
  "amount": 50.0, // Optional, defaults to full amount
  "reason": "requested_by_customer",
  "bookingId": "booking_123" // Optional
}
```

#### GET /api/payments/refund

Get refund information for a payment.

**Parameters:**

- `payment_intent_id` (query) - Payment intent ID

### Admin Endpoints

#### GET /api/admin/payments/disputes

Get all payment disputes with enriched data.

**Parameters:**

- `page` (query) - Page number (default: 1)
- `limit` (query) - Items per page (default: 20)
- `status` (query) - Filter by dispute status

#### POST /api/admin/payments/disputes

Submit evidence for a payment dispute.

**Body:**

```json
{
  "disputeId": "dp_test_123",
  "evidence": {
    "customer_communication": "Email thread with customer",
    "receipt": "Receipt URL",
    "shipping_documentation": "Tracking number"
  },
  "submitEvidence": true
}
```

#### GET /api/admin/bookings/confirmation

Get booking confirmation statistics and failed confirmations.

**Parameters:**

- `include_failures` (query) - Include failed confirmations (default: false)

#### POST /api/admin/bookings/confirmation

Retry or manually confirm failed booking confirmations.

**Body:**

```json
{
  "bookingId": "booking_123",
  "action": "retry_confirmation" // or "manual_confirm"
}
```

## Client-Side Integration

### PaymentStatusClient

The `PaymentStatusClient` provides real-time payment status monitoring for client applications.

```javascript
import { paymentStatusClient } from "@/lib/payment-status-client";

// Start monitoring payment status
paymentStatusClient.startMonitoring(
  "pi_test_123",
  (statusUpdate) => {
    console.log("Status update:", statusUpdate);
    // Handle status change in UI
  },
  (error) => {
    console.error("Monitoring error:", error);
  }
);

// Stop monitoring
paymentStatusClient.stopMonitoring("pi_test_123");

// Get current status (one-time)
const status = await paymentStatusClient.getPaymentStatus("pi_test_123");

// Process refund
const refund = await paymentStatusClient.processRefund(
  "pi_test_123",
  50.0,
  "requested_by_customer"
);
```

### React Hook (Optional)

```javascript
import { usePaymentStatus } from "@/hooks/usePaymentStatus";

function PaymentStatusComponent({ paymentIntentId }) {
  const {
    status,
    loading,
    error,
    startMonitoring,
    stopMonitoring,
    processRefund,
  } = usePaymentStatus(paymentIntentId);

  useEffect(() => {
    startMonitoring();
    return () => stopMonitoring();
  }, [startMonitoring, stopMonitoring]);

  if (loading) return <div>Loading payment status...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <p>Status: {status?.newStatus || status?.status}</p>
      {/* UI for payment status */}
    </div>
  );
}
```

## Webhook Events

The system handles the following Stripe webhook events:

### Payment Events

- `payment_intent.succeeded` - Payment completed successfully
- `payment_intent.payment_failed` - Payment failed
- `payment_intent.canceled` - Payment canceled
- `payment_intent.requires_action` - 3D Secure or other action required

### Refund Events

- `refund.created` - Refund initiated
- `refund.updated` - Refund status changed

### Dispute Events

- `charge.dispute.created` - Payment dispute created

### Invoice Events (Future)

- `invoice.payment_succeeded` - Invoice payment succeeded
- `invoice.payment_failed` - Invoice payment failed

## Email Notifications

The system automatically sends email notifications for:

1. **Payment Confirmation** - Sent when payment succeeds
2. **Booking Confirmation** - Sent when booking is confirmed
3. **Payment Failure** - Sent when payment fails with retry instructions
4. **Refund Notification** - Sent when refund is processed
5. **Status Updates** - Sent when booking status changes
6. **Admin Alerts** - Sent for disputes and confirmation failures

## Error Handling

### Payment Status Update Failures

- Automatic retry with exponential backoff
- Fallback to manual admin intervention
- Comprehensive logging for debugging

### Booking Confirmation Failures

- Automatic failure detection and logging
- Admin notification for manual review
- Retry mechanisms for transient failures

### Webhook Processing Failures

- Idempotent webhook handling
- Duplicate event detection
- Error logging and monitoring

## Security Considerations

### Access Control

- User can only access their own payment data
- Admin-only endpoints for management functions
- Proper authentication and authorization

### Data Protection

- Sensitive payment data is never logged
- PCI DSS compliance for payment handling
- Secure webhook signature verification

### Rate Limiting

- API endpoints have appropriate rate limits
- Webhook processing is throttled to prevent abuse
- Real-time connections have connection limits

## Monitoring and Logging

### Transaction Logging

All payment events are logged using `PaymentTransactionLogger`:

```javascript
await PaymentTransactionLogger.logPaymentSucceeded({
  paymentIntentId: "pi_test_123",
  bookingId: "booking_123",
  userId: "user_123",
  amount: 100,
  currency: "usd",
});
```

### Performance Monitoring

- Real-time status update latency
- Webhook processing time
- Email notification delivery rates
- Booking confirmation success rates

### Error Tracking

- Payment processing failures
- Webhook processing errors
- Email delivery failures
- Booking confirmation failures

## Configuration

### Environment Variables

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email Configuration
SENDGRID_API_KEY=SG...
SENDGRID_FROM_EMAIL=noreply@care.xyz

# Admin Configuration
ADMIN_EMAIL=admin@care.xyz

# Application URLs
NEXT_PUBLIC_BASE_URL=https://care.xyz
```

### Feature Flags

```javascript
// Enable/disable real-time status updates
ENABLE_REALTIME_STATUS_UPDATES = true;

// Enable/disable automatic booking confirmation
ENABLE_AUTO_BOOKING_CONFIRMATION = true;

// Enable/disable email notifications
ENABLE_EMAIL_NOTIFICATIONS = true;
```

## Testing

### Unit Tests

Run payment status management tests:

```bash
npm test src/lib/__tests__/payment-status-manager.test.js
```

### Integration Tests

Test webhook processing:

```bash
# Use Stripe CLI to forward webhooks
stripe listen --forward-to localhost:3000/api/stripe/webhook

# Trigger test events
stripe trigger payment_intent.succeeded
stripe trigger payment_intent.payment_failed
```

### Manual Testing

1. Create a test payment intent
2. Monitor status updates in real-time
3. Process test refunds
4. Verify email notifications

## Deployment Checklist

- [ ] Configure Stripe webhook endpoints
- [ ] Set up environment variables
- [ ] Configure SendGrid email templates
- [ ] Set up monitoring and alerting
- [ ] Test webhook processing
- [ ] Verify email delivery
- [ ] Test real-time status updates
- [ ] Configure admin access

## Troubleshooting

### Common Issues

1. **Webhook not receiving events**

   - Verify webhook URL is accessible
   - Check webhook signature verification
   - Ensure correct webhook secret

2. **Real-time updates not working**

   - Check Server-Sent Events support
   - Verify authentication
   - Check network connectivity

3. **Email notifications not sending**

   - Verify SendGrid configuration
   - Check email queue processing
   - Review email template IDs

4. **Booking confirmation failures**
   - Check payment status in Stripe
   - Verify booking exists in database
   - Review error logs for details

### Debug Commands

```bash
# Check payment status
curl -X GET "http://localhost:3000/api/payments/status?payment_intent_id=pi_test_123"

# Test webhook processing
curl -X POST "http://localhost:3000/api/stripe/webhook" \
  -H "Content-Type: application/json" \
  -H "Stripe-Signature: test_signature" \
  -d '{"type": "payment_intent.succeeded", "data": {...}}'

# Monitor real-time updates
curl -N "http://localhost:3000/api/payments/status/stream?payment_intent_id=pi_test_123"
```

## Future Enhancements

1. **Advanced Analytics**

   - Payment success rates by region
   - Dispute resolution metrics
   - Customer payment behavior analysis

2. **Machine Learning**

   - Fraud detection for payments
   - Predictive dispute prevention
   - Automated refund recommendations

3. **Multi-Currency Support**

   - Dynamic currency conversion
   - Regional payment methods
   - Currency-specific refund policies

4. **Advanced Notifications**
   - SMS notifications for critical events
   - Push notifications for mobile apps
   - Slack/Teams integration for admin alerts
