import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { dbConnect } from "@/lib/dbConnect";
import { ObjectId } from "mongodb";
import nodemailer from "nodemailer";

// Create booking
export async function POST(request) {
  try {
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookingData = await request.json();

    // Validate required fields
    const requiredFields = [
      "serviceId",
      "serviceName",
      "duration",
      "location",
      "totalCost",
    ];
    for (const field of requiredFields) {
      if (!bookingData[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    // Connect to database
    const bookingsCollection = dbConnect("bookings");

    // Create booking document
    const booking = {
      ...bookingData,
      _id: new ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Insert booking
    const result = await bookingsCollection.insertOne(booking);

    // Send confirmation email
    try {
      await sendBookingConfirmationEmail(booking);
    } catch (emailError) {
      console.error("Failed to send confirmation email:", emailError);
      // Don't fail the booking if email fails
    }

    return NextResponse.json({
      success: true,
      bookingId: result.insertedId,
      message: "Booking created successfully",
    });
  } catch (error) {
    console.error("Booking creation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Get user bookings
export async function GET(request) {
  try {
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookingsCollection = dbConnect("bookings");

    // Get bookings for the current user
    const bookings = await bookingsCollection
      .find({ userEmail: session.user.email })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("Get bookings error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Send booking confirmation email
async function sendBookingConfirmationEmail(booking) {
  const transporter = nodemailer.createTransporter({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: booking.userEmail,
    subject: "Booking Confirmation - Care.xyz",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #3B82F6;">Booking Confirmation</h2>
        
        <p>Dear ${booking.userName},</p>
        
        <p>Thank you for booking with Care.xyz! Your booking has been confirmed.</p>
        
        <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Booking Details:</h3>
          <p><strong>Service:</strong> ${booking.serviceName}</p>
          <p><strong>Duration:</strong> ${booking.duration} hours</p>
          <p><strong>Total Cost:</strong> ৳${booking.totalCost}</p>
          <p><strong>Status:</strong> ${booking.status}</p>
          <p><strong>Location:</strong> ${booking.location.address}, ${booking.location.area}, ${booking.location.city}, ${booking.location.district}, ${booking.location.division}</p>
        </div>
        
        <p>Our team will contact you shortly to confirm the caregiver assignment and schedule.</p>
        
        <p>If you have any questions, please contact us at support@care.xyz</p>
        
        <p>Best regards,<br>Care.xyz Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}
