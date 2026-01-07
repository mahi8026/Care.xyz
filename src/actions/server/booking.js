"use server";
import { dbConnect } from "@/lib/dbConnect";
import nodemailer from "nodemailer";

export async function createBookingAction(data) {
  try {
    const bookings = dbConnect("bookings");
    await bookings.insertOne(data);

    // CHALLENGE: Send Email Invoice
    await sendInvoice(data);

    return { success: true };
  } catch (error) {
    console.error(error);
    return { success: false };
  }
}

async function sendInvoice(booking) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: '"Care.xyz" <no-reply@care.xyz>',
    to: booking.userEmail,
    subject: `Invoice for ${booking.serviceName}`,
    html: `
      <h2>Hello ${booking.userName},</h2>
      <p>Thank you for booking with Care.xyz. Your request is currently <b>Pending</b>.</p>
      <hr />
      <p><b>Service:</b> ${booking.serviceName}</p>
      <p><b>Duration:</b> ${booking.duration} units</p>
      <p><b>Total Amount:</b> $${booking.totalCost}</p>
      <p><b>Location:</b> ${booking.location.address}, ${booking.location.area}</p>
      <hr />
      <p>Our team will contact you shortly for confirmation.</p>
    `,
  };

  return transporter.sendMail(mailOptions);
}