import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import emailQueueProcessor from "@/lib/email-queue-processor";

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

    // Get email queue statistics
    const stats = await emailQueueProcessor.getQueueStats();

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching email queue stats:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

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

    const { action } = await request.json();

    switch (action) {
      case "start_processor":
        emailQueueProcessor.start();
        return NextResponse.json({
          message: "Email queue processor started",
          success: true,
        });

      case "stop_processor":
        emailQueueProcessor.stop();
        return NextResponse.json({
          message: "Email queue processor stopped",
          success: true,
        });

      case "process_queue":
        await emailQueueProcessor.processQueue();
        return NextResponse.json({
          message: "Email queue processed manually",
          success: true,
        });

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error managing email queue:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
