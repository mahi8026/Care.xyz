import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

export async function GET() {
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

    // For now, return hardcoded services since we don't have a Service model yet
    // In a real implementation, you would fetch from database
    const services = [
      {
        id: "baby-care",
        title: "Baby Care",
        description: "Professional baby care services for infants and toddlers",
        hourlyRate: 500,
        minHours: 2,
        maxHours: 12,
        features: [
          "Feeding and diaper changing",
          "Sleep routine management",
          "Play and development activities",
          "Basic health monitoring",
        ],
        isActive: true,
        bookingsCount: 25,
        rating: "4.8",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "elderly-care",
        title: "Elderly Care",
        description: "Compassionate care services for elderly family members",
        hourlyRate: 600,
        minHours: 3,
        maxHours: 24,
        features: [
          "Personal care assistance",
          "Medication reminders",
          "Companionship and conversation",
          "Light housekeeping",
          "Mobility assistance",
        ],
        isActive: true,
        bookingsCount: 18,
        rating: "4.9",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sick-care",
        title: "Sick People Care",
        description: "Specialized care for individuals recovering from illness",
        hourlyRate: 700,
        minHours: 4,
        maxHours: 24,
        features: [
          "Medical care assistance",
          "Medication management",
          "Recovery support",
          "Vital signs monitoring",
          "Comfort care",
        ],
        isActive: true,
        bookingsCount: 12,
        rating: "4.7",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    return NextResponse.json(services);
  } catch (error) {
    console.error("Error fetching services:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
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

    const { serviceId, updates } = await request.json();

    if (!serviceId) {
      return NextResponse.json(
        { error: "Service ID is required" },
        { status: 400 }
      );
    }

    // For now, return success message since we don't have Service model
    // In a real implementation, you would update the database
    return NextResponse.json({
      message: "Service updated successfully",
      serviceId,
      updates,
    });
  } catch (error) {
    console.error("Error updating service:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
