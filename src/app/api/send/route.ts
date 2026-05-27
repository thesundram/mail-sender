import { NextResponse } from "next/server";
import { sendMail } from "@/lib/mailer";
import { startScheduler } from "@/lib/scheduler";

export async function POST(req: Request) {
  // Spin up the background scheduler task if it isn't running
  startScheduler();

  try {
    const formData = await req.formData();
    const to = formData.get("to") as string;
    const subject = formData.get("subject") as string;
    const text = formData.get("text") as string;
    const html = formData.get("html") as string;
    const attachmentFile = formData.get("attachment") as File | null;

    if (!to) {
      return NextResponse.json({ error: "Recipient email (to) is required." }, { status: 400 });
    }

    let attachment = undefined;
    if (attachmentFile && attachmentFile.size > 0) {
      const buffer = Buffer.from(await attachmentFile.arrayBuffer());
      attachment = {
        filename: attachmentFile.name,
        content: buffer.toString("base64"),
      };
    }

    const messageId = await sendMail({
      to,
      subject,
      text,
      html,
      attachment,
    });

    return NextResponse.json({
      success: true,
      message: "Email sent successfully!",
      messageId,
    });
  } catch (error: any) {
    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred while sending the email." },
      { status: 500 }
    );
  }
}
