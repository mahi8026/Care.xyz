import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route.js";
import { Payment } from "../../../../../lib/models/Payment.js";
import { Booking } from "../../../../../lib/models/Booking.js";
import { User } from "../../../../../lib/models/User.js";
import jsPDF from "jspdf";
import "jspdf-autotable";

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

    // Only generate receipts for successful payments
    if (payment.status !== "succeeded") {
      return NextResponse.json(
        { error: "Receipt not available for this payment status" },
        { status: 400 }
      );
    }

    // Fetch associated data
    const [booking, user] = await Promise.all([
      payment.bookingId ? Booking.findById(payment.bookingId) : null,
      User.findById(payment.userId),
    ]);

    // Generate PDF receipt
    const pdfBuffer = await generateReceiptPDF(payment, booking, user);

    // Return PDF as response
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="receipt-${paymentId}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("Error generating receipt:", error);
    return NextResponse.json(
      { error: "Failed to generate receipt" },
      { status: 500 }
    );
  }
}

async function generateReceiptPDF(payment, booking, user) {
  const doc = new jsPDF();

  // Company header
  doc.setFontSize(24);
  doc.setTextColor(37, 99, 235); // Blue color
  doc.text("Care.xyz", 20, 30);

  doc.setFontSize(12);
  doc.setTextColor(107, 114, 128); // Gray color
  doc.text("Professional Care Services", 20, 40);
  doc.text("support@care.xyz | www.care.xyz", 20, 48);

  // Receipt title
  doc.setFontSize(20);
  doc.setTextColor(17, 24, 39); // Dark gray
  doc.text("Payment Receipt", 20, 70);

  // Receipt details
  doc.setFontSize(12);
  doc.setTextColor(75, 85, 99);

  const receiptInfo = [
    ["Receipt #:", `${payment._id.slice(-8)}`],
    [
      "Date:",
      new Date(payment.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    ],
    [
      "Payment Method:",
      `${payment.paymentMethod?.brand || "Card"} •••• ${
        payment.paymentMethod?.last4 || "****"
      }`,
    ],
    ["Transaction ID:", payment.stripePaymentIntentId],
  ];

  let yPos = 85;
  receiptInfo.forEach(([label, value]) => {
    doc.text(label, 20, yPos);
    doc.text(value, 80, yPos);
    yPos += 8;
  });

  // Customer information
  yPos += 10;
  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  doc.text("Bill To:", 20, yPos);

  yPos += 10;
  doc.setFontSize(12);
  doc.setTextColor(75, 85, 99);
  doc.text(user?.name || "Customer", 20, yPos);
  if (user?.email) {
    yPos += 8;
    doc.text(user.email, 20, yPos);
  }

  // Service details table
  yPos += 20;
  const tableData = [];

  if (booking) {
    tableData.push([
      booking.serviceName || "Care Service",
      `${booking.duration || 1} hours`,
      `$${(payment.amount / (booking.duration || 1)).toFixed(2)}`,
      `$${payment.amount.toFixed(2)}`,
    ]);
  } else {
    tableData.push([
      "Care Service",
      "1",
      `$${payment.amount.toFixed(2)}`,
      `$${payment.amount.toFixed(2)}`,
    ]);
  }

  doc.autoTable({
    startY: yPos,
    head: [["Service", "Duration", "Rate", "Amount"]],
    body: tableData,
    theme: "grid",
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontSize: 12,
      fontStyle: "bold",
    },
    bodyStyles: {
      fontSize: 11,
      textColor: [75, 85, 99],
    },
    columnStyles: {
      0: { cellWidth: 80 },
      1: { cellWidth: 30, halign: "center" },
      2: { cellWidth: 30, halign: "right" },
      3: { cellWidth: 40, halign: "right" },
    },
  });

  // Payment summary
  const finalY = doc.lastAutoTable.finalY + 20;

  // Subtotal
  doc.setFontSize(12);
  doc.text("Subtotal:", 130, finalY);
  doc.text(`$${payment.amount.toFixed(2)}`, 170, finalY, { align: "right" });

  // Refunds (if any)
  let summaryY = finalY;
  if (payment.refunds && payment.refunds.length > 0) {
    const totalRefunded = payment.refunds.reduce(
      (sum, refund) => sum + refund.amount,
      0
    );
    summaryY += 8;
    doc.setTextColor(220, 38, 38); // Red color for refunds
    doc.text("Refunded:", 130, summaryY);
    doc.text(`-$${totalRefunded.toFixed(2)}`, 170, summaryY, {
      align: "right",
    });
  }

  // Total
  summaryY += 12;
  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  doc.setFont(undefined, "bold");
  doc.text("Total Paid:", 130, summaryY);

  const netAmount =
    payment.amount -
    (payment.refunds?.reduce((sum, r) => sum + r.amount, 0) || 0);
  doc.text(`$${netAmount.toFixed(2)}`, 170, summaryY, { align: "right" });

  // Booking information (if available)
  if (booking) {
    summaryY += 25;
    doc.setFontSize(14);
    doc.setFont(undefined, "bold");
    doc.text("Service Details:", 20, summaryY);

    summaryY += 10;
    doc.setFontSize(11);
    doc.setFont(undefined, "normal");
    doc.setTextColor(75, 85, 99);

    const serviceDetails = [
      ["Booking ID:", `#${booking._id.slice(-8)}`],
      [
        "Scheduled Date:",
        new Date(booking.scheduledDate).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      ],
      ["Duration:", `${booking.duration} hours`],
      [
        "Status:",
        booking.status.charAt(0).toUpperCase() + booking.status.slice(1),
      ],
    ];

    if (booking.location?.address) {
      serviceDetails.push([
        "Location:",
        `${booking.location.address}, ${booking.location.city}`,
      ]);
    }

    serviceDetails.forEach(([label, value]) => {
      doc.text(label, 20, summaryY);
      doc.text(value, 80, summaryY);
      summaryY += 8;
    });
  }

  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(10);
  doc.setTextColor(156, 163, 175);
  doc.text("Thank you for choosing Care.xyz!", 20, pageHeight - 30);
  doc.text("For support, contact us at support@care.xyz", 20, pageHeight - 22);
  doc.text(
    `Generated on ${new Date().toLocaleDateString("en-US")}`,
    20,
    pageHeight - 14
  );

  // Payment status indicator
  if (payment.status === "succeeded") {
    doc.setFontSize(12);
    doc.setTextColor(34, 197, 94); // Green color
    doc.setFont(undefined, "bold");
    doc.text("✓ PAID", 150, pageHeight - 25);
  }

  return Buffer.from(doc.output("arraybuffer"));
}
