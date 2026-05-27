import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req: Request) {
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

    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    if (!emailUser || !emailPass) {
      return NextResponse.json(
        { error: "Email configuration (EMAIL_USER or EMAIL_PASS) is missing in .env file." },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    const mailOptions: any = {
      from: `"Praveen Mathur | Uttam Innovative Solutions" <${emailUser}>`,
      to,
      subject: subject || "Greetings from Uttam Innovative Solutions",
      text: text || "",
      html: html || text || "",
    };

    if (attachmentFile && attachmentFile.size > 0) {
      const buffer = Buffer.from(await attachmentFile.arrayBuffer());
      mailOptions.attachments = [
        {
          filename: attachmentFile.name,
          content: buffer,
        },
      ];
    }

    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully: %s", info.messageId);

    return NextResponse.json({
      success: true,
      message: "Email sent successfully!",
      messageId: info.messageId,
    });
  } catch (error: any) {
    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: error.message || "An error occurred while sending the email." },
      { status: 500 }
    );
  }
}
