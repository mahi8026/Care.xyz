import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Return the same services data that's available publicly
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
        createdAt: new Date().toISOString(),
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
        createdAt: new Date().toISOString(),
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
        createdAt: new Date().toISOString(),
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
