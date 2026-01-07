import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route.js";
import { Payment } from "../../../../../lib/models/Payment.js";
import { Booking } from "../../../../../lib/models/Booking.js";
import { User } from "../../../../../lib/models/User.js";
import { PaymentTransactionLogger } from "../../../../../lib/payment-transaction-logger.js";
import EmailNotifications from "../../../../../lib/email-notifications.js";

export async function POST(request, { params }) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const paymentId = params.id;
    const { reason, description, evidence = [] } = await request.json();

    // Validate input
    if (!reason || !description) {
      return NextResponse.json(
        { error: "Reason and description are required" },
        { status: 400 }
      );
    }

    // Fetch payment details
    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    // Verify payment belongs to the authenticated user
    if (payment.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized access to payment" },
        { status: 403 }
      );
    }

    // Check if payment is eligible for dispute
    if (payment.status !== "succeeded") {
      return NextResponse.json(
        { error: "Only successful payments can be disputed" },
        { status: 400 }
      );
    }

    // Check if dispute already exists
    if (payment.metadata?.disputeId) {
      return NextResponse.json(
        { error: "A dispute has already been filed for this payment" },
        { status: 400 }
      );
    }

    // Generate dispute ID
    const disputeId = `disp_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Update payment with dispute information
    await payment.update({
      status: "disputed",
      metadata: {
        ...payment.metadata,
        disputeId,
        disputeReason: reason,
        disputeDescription: description,
        disputeStatus: "submitted",
        disputeCreatedAt: new Date(),
        disputeEvidence: evidence,
      },
    });

    // Fetch associated booking and user for notifications
    const [booking, user] = await Promise.all([
      payment.bookingId ? Booking.findById(payment.bookingId) : null,
      User.findById(payment.userId),
    ]);

    // Update booking status if exists
    if (booking) {
      await booking.update({
        status: "disputed",
        paymentStatus: "disputed",
      });
    }

    // Log dispute creation
    await PaymentTransactionLogger.logTransaction({
      type: "dispute_created",
      paymentIntentId: payment.stripePaymentIntentId,
      paymentId: payment._id.toString(),
      bookingId: booking?._id?.toString(),
      userId: payment.userId,
      disputeId,
      disputeReason: reason,
      disputeDescription: description,
    });

    // Send notifications
    await Promise.all([
      // Notify user about dispute submission
      sendDisputeConfirmationEmail(user, payment, booking, {
        disputeId,
        reason,
        description,
      }),

      // Notify admin about new dispute
      sendAdminDisputeNotification(payment, booking, user, {
        disputeId,
        reason,
        description,
        evidence,
      }),
    ]);

    return NextResponse.json({
      success: true,
      disputeId,
      message:
        "Dispute submitted successfully. We will review your case and get back to you within 5-7 business days.",
      payment: payment.toSecureObject(),
    });
  } catch (error) {
    console.error("Error submitting dispute:", error);
    return NextResponse.json(
      { error: "Failed to submit dispute" },
      { status: 500 }
    );
  }
}

async function sendDisputeConfirmationEmail(
  user,
  payment,
  booking,
  disputeData
) {
  try {
    if (!user?.email) return;

    const emailData = {
      type: "dispute_confirmation",
      recipient: user.email,
      subject: `Dispute Submitted - Case #${disputeData.disputeId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #2563eb; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Care.xyz</h1>
          </div>
          
          <div style="background-color: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">Dispute Submitted Successfully</h2>
            
            <p style="color: #4b5563; margin-bottom: 20px;">
              Hello ${user.name || "Valued Customer"},
            </p>
            
            <p style="color: #4b5563; margin-bottom: 20px;">
              We have received your dispute for the following payment. Our team will review your case and get back to you within 5-7 business days.
            </p>
            
            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #1f2937; margin-top: 0;">Dispute Details</h3>
              <p><strong>Case ID:</strong> ${disputeData.disputeId}</p>
              <p><strong>Payment Amount:</strong> $${payment.amount.toFixed(
                2
              )}</p>
              <p><strong>Reason:</strong> ${disputeData.reason
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase())}</p>
              <p><strong>Payment ID:</strong> #${payment._id.slice(-8)}</p>
              ${
                booking
                  ? `<p><strong>Service:</strong> ${booking.serviceName}</p>`
                  : ""
              }
              <p><strong>Submitted:</strong> ${new Date().toLocaleDateString(
                "en-US",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )}</p>
            </div>
            
            <div style="background-color: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="color: #92400e; margin: 0; font-size: 14px;">
                <strong>What happens next?</strong><br>
                • Our dispute resolution team will review your case<br>
                • We may contact you for additional information<br>
                • You will receive updates via email<br>
                • Resolution typically takes 5-7 business days
              </p>
            </div>
            
            <p style="color: #4b5563; margin-bottom: 20px;">
              If you have any questions or need to provide additional information, please reply to this email or contact our support team.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_BASE_URL}/payment-history/${
        payment._id
      }" 
                 style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Payment Details
              </a>
            </div>
          </div>
          
          <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; color: #6b7280; font-size: 14px;">
            <p style="margin: 0;">© 2024 Care.xyz. All rights reserved.</p>
            <p style="margin: 5px 0 0 0;">Need help? Contact us at support@care.xyz</p>
          </div>
        </div>
      `,
      priority: "high",
      userId: user._id,
      paymentId: payment._id,
    };

    // Queue email for sending
    const EmailQueue = (await import("../../../../../lib/models/EmailQueue.js"))
      .default;
    await EmailQueue.addToQueue(emailData);

    console.log(`Dispute confirmation email queued for ${user.email}`);
  } catch (error) {
    console.error("Error sending dispute confirmation email:", error);
  }
}

async function sendAdminDisputeNotification(
  payment,
  booking,
  user,
  disputeData
) {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || "admin@care.xyz";

    const emailData = {
      type: "admin_dispute_notification",
      recipient: adminEmail,
      subject: `New Payment Dispute - Case #${disputeData.disputeId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #dc2626; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🚨 New Payment Dispute</h1>
          </div>
          
          <div style="background-color: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">Dispute Requires Review</h2>
            
            <p style="color: #4b5563; margin-bottom: 20px;">
              A new payment dispute has been submitted and requires immediate attention.
            </p>
            
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #dc2626; margin-top: 0;">Dispute Information</h3>
              <p><strong>Case ID:</strong> ${disputeData.disputeId}</p>
              <p><strong>Customer:</strong> ${user?.name || "Unknown"} (${
        user?.email || "No email"
      })</p>
              <p><strong>Payment ID:</strong> ${payment._id}</p>
              <p><strong>Payment Intent:</strong> ${
                payment.stripePaymentIntentId
              }</p>
              <p><strong>Amount:</strong> $${payment.amount.toFixed(2)}</p>
              <p><strong>Reason:</strong> ${disputeData.reason
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase())}</p>
              ${
                booking
                  ? `<p><strong>Service:</strong> ${booking.serviceName}</p>`
                  : ""
              }
              ${
                booking
                  ? `<p><strong>Booking ID:</strong> ${booking._id}</p>`
                  : ""
              }
              <p><strong>Submitted:</strong> ${new Date().toLocaleDateString(
                "en-US",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )}</p>
            </div>
            
            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h4 style="color: #1f2937; margin-top: 0;">Customer Description:</h4>
              <p style="color: #4b5563; font-style: italic;">"${
                disputeData.description
              }"</p>
            </div>
            
            ${
              disputeData.evidence && disputeData.evidence.length > 0
                ? `
              <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h4 style="color: #0369a1; margin-top: 0;">Evidence Provided:</h4>
                <ul style="color: #0369a1;">
                  ${disputeData.evidence
                    .map((item) => `<li>${item}</li>`)
                    .join("")}
                </ul>
              </div>
            `
                : ""
            }
            
            <div style="background-color: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="color: #92400e; margin: 0; font-size: 14px;">
                <strong>Action Required:</strong><br>
                • Review the dispute details and evidence<br>
                • Contact the customer if additional information is needed<br>
                • Make a decision within 5-7 business days<br>
                • Update the dispute status in the admin panel
              </p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_BASE_URL}/admin/disputes/${
        disputeData.disputeId
      }" 
                 style="background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin-right: 10px;">
                Review Dispute
              </a>
              <a href="${process.env.NEXT_PUBLIC_BASE_URL}/admin/payments/${
        payment._id
      }" 
                 style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Payment
              </a>
            </div>
          </div>
          
          <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; color: #6b7280; font-size: 14px;">
            <p style="margin: 0;">Care.xyz Admin Notification System</p>
          </div>
        </div>
      `,
      priority: "urgent",
    };

    // Queue email for sending
    const EmailQueue = (await import("../../../../../lib/models/EmailQueue.js"))
      .default;
    await EmailQueue.addToQueue(emailData);

    console.log(`Admin dispute notification queued for ${adminEmail}`);
  } catch (error) {
    console.error("Error sending admin dispute notification:", error);
  }
}
