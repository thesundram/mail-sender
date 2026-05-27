import { NextResponse } from "next/server";
import { addToQueue, readQueue, removeFromQueue, startScheduler } from "@/lib/scheduler";

export async function GET() {
  // Ensure the scheduler loop is active
  startScheduler();
  
  const queue = readQueue();
  
  // Format items, keeping attachment filename but omitting large base64 payload
  const formattedQueue = queue.map((item) => ({
    id: item.id,
    to: item.to,
    subject: item.subject,
    scheduledAt: item.scheduledAt,
    hasAttachment: !!item.attachment,
    attachmentName: item.attachment ? item.attachment.filename : null,
  }));
  
  return NextResponse.json({ success: true, queue: formattedQueue });
}

export async function POST(req: Request) {
  startScheduler();
  
  try {
    const formData = await req.formData();
    const to = formData.get("to") as string;
    const subject = formData.get("subject") as string;
    const text = formData.get("text") as string;
    const html = formData.get("html") as string;
    const scheduledAt = formData.get("scheduledAt") as string; // Expects ISO datetime string
    const attachmentFile = formData.get("attachment") as File | null;

    if (!to || !scheduledAt) {
      return NextResponse.json(
        { error: "Recipient email (to) and scheduled time (scheduledAt) are required." },
        { status: 400 }
      );
    }

    let attachment = undefined;
    if (attachmentFile && attachmentFile.size > 0) {
      const buffer = Buffer.from(await attachmentFile.arrayBuffer());
      attachment = {
        filename: attachmentFile.name,
        content: buffer.toString("base64"),
      };
    }

    // Generate a unique short ID for this task
    const id = Math.random().toString(36).substring(2, 9);
    
    addToQueue({
      id,
      to,
      subject,
      text,
      html,
      scheduledAt,
      attachment,
    });

    return NextResponse.json({
      success: true,
      message: "Email scheduled successfully!",
      id,
    });
  } catch (error: any) {
    console.error("Error scheduling email:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred while scheduling the email." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  startScheduler();
  
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing scheduled task ID." }, { status: 400 });
    }

    const removed = removeFromQueue(id);
    if (removed) {
      return NextResponse.json({ success: true, message: "Scheduled email canceled successfully." });
    } else {
      return NextResponse.json({ error: "Scheduled email not found or already sent." }, { status: 404 });
    }
  } catch (error: any) {
    console.error("Error canceling scheduled email:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred while canceling the scheduled email." },
      { status: 500 }
    );
  }
}
