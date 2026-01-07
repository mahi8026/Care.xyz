"use server";
import { dbConnect } from "@/lib/dbConnect"; // Updated to match your actual export
import { redirect } from "next/navigation";
import nodemailer from "nodemailer";

export async function createBooking(data) {
  // Use your actual dbConnect function
  const bookings = dbConnect("bookings"); 
  
  // 1. Save Booking to MongoDB
  await bookings.insertOne({
    ...data,
    createdAt: new Date(),
    status: "Pending", // Ensure default status is set
  });

  // 2. Challenge: Send Email Invoice
  // Make sure EMAIL_USER and EMAIL_PASS are in your .env
  await sendInvoiceEmail(data.userEmail, data);

  // 3. Redirect user to their dashboard
  redirect("/my-bookings");
}

async function sendInvoiceEmail(to, booking) {
  const transporter = nodemailer.createTransport({
    service: "gmail", 
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Use an App Password, not your real password
    },
  });

  const mailOptions = {
    from: `"Care.xyz" <${process.env.EMAIL_USER}>`,
    to: to,
    subject: `Booking Confirmation - ${booking.serviceName}`,
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
        <h1 style="color: #2563eb;">Booking Confirmed!</h1>
        <p>Hello,</p>
        <p>Your booking for <strong>${booking.serviceName}</strong> has been received.</p>
        <hr />
        <p><strong>Details:</strong></p>
        <ul>
          <li><strong>Duration:</strong> ${booking.duration} units</li>
          <li><strong>Total Cost:</strong> $${booking.totalCost}</li>
          <li><strong>Status:</strong> Pending</li>
        </ul>
        <p>Location: ${booking.location.address}, ${booking.location.area}</p>
        <hr />
        <p>Thank you for choosing Care.xyz!</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Email failed to send:", error);
    // We don't throw error here so the DB entry still persists
  }
}