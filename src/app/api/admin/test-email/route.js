import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import emailService from "@/lib/email-service";
import emailQueueProcessor from "@/lib/email-queue-processor";

export async function POST(request) {
  try {
    const session = await getServerSession();

    // Check if user is authenticated and is admin
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check admin privileges
    const adminEmails = [
      "admin@care.xyz",
      "mahimrahman07@gmail.com",
      "narutominato14@gmail.com",
    ];
    if (!adminEmails.includes(session.user.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { testType, recipient } = await request.json();

    if (!recipient) {
      return NextResponse.json(
        { error: "Recipient email is required" },
        { status: 400 }
      );
    }

    let result;

    switch (testType) {
      case "configuration":
        // Test basic email service configuration
        result = await emailService.testConfiguration();
        break;

      case "simple_email":
        // Send a simple test email
        result = await emailService.sendEmail({
          recipient,
          subject: "Care.xyz Email Service Test",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">Email Service Test</h2>
              <p>This is a test email from Care.xyz to verify that the email service is working correctly.</p>
              <p><strong>Test Details:</strong></p>
              <ul>
                <li>Sent at: ${new Date().toISOString()}</li>
                <li>Recipient: ${recipient}</li>
                <li>Service: SendGrid</li>
              </ul>
              <p>If you received this email, the email service is configured correctly!</p>
              <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 14px;">
                This is a test email from Care.xyz. Please do not reply to this message.
              </p>
            </div>
          `,
          text: `
            Email Service Test
            
            This is a test email from Care.xyz to verify that the email service is working correctly.
            
            Test Details:
            - Sent at: ${new Date().toISOString()}
            - Recipient: ${recipient}
            - Service: SendGrid
            
            If you received this email, the email service is configured correctly!
          `,
        });
        break;

      case "booking_confirmation":
        // Test booking confirmation email with mock data
        const mockBooking = {
          id: "test-booking-123",
          serviceName: "Baby Care",
          duration: 4,
          totalCost: 120,
          scheduledDate: new Date(),
          location: {
            address: "123 Test Street",
            area: "Test Area",
            city: "Test City",
            division: "Test Division",
          },
          specialInstructions: "This is a test booking confirmation email.",
        };

        const mockUser = {
          name: "Test User",
          email: recipient,
        };

        result = await emailService.sendBookingConfirmation(
          mockBooking,
          mockUser
        );
        break;

      case "queue_test":
        // Test email queue functionality
        const queueResult = await emailQueueProcessor.addToQueue({
          type: "notification",
          recipient,
          subject: "Care.xyz Email Queue Test",
          dynamicData: {
            userName: "Test User",
            message:
              "This is a test email sent through the email queue system.",
            timestamp: new Date().toISOString(),
          },
          priority: "normal",
        });

        // Process the queue immediately for testing
        await emailQueueProcessor.processQueue();

        result = {
          success: true,
          message: "Email queued and processed successfully",
          queueId: queueResult._id,
        };
        break;

      default:
        return NextResponse.json(
          { error: "Invalid test type" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      testType,
      recipient,
      result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error testing email:", error);
    return NextResponse.json(
      {
        error: "Email test failed",
        details: error.message,
        testType: request.body?.testType || "unknown",
      },
      { status: 500 }
    );
  }
}
