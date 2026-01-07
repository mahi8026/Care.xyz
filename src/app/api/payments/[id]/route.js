import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route.js";
import { Payment } from "../../../../lib/models/Payment.js";
import { Booking } from "../../../../lib/models/Booking.js";

export async function GET(request, { params }) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const paymentId = params.id;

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

    // Fetch associated booking if exists
    let booking = null;
    if (payment.bookingId) {
      try {
        booking = await Booking.findById(payment.bookingId);

        // Verify booking belongs to the same user
        if (booking && booking.userId !== session.user.id) {
          booking = null; // Don't expose other users' booking details
        }
      } catch (error) {
        console.error("Error fetching booking:", error);
        // Continue without booking details
      }
    }

    return NextResponse.json({
      success: true,
      payment: payment.toSecureObject(),
      booking: booking?.toSecureObject() || null,
    });
  } catch (error) {
    console.error("Error fetching payment details:", error);
    return NextResponse.json(
      { error: "Failed to fetch payment details" },
      { status: 500 }
    );
  }
}
