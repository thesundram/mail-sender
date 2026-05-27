import nodemailer from "nodemailer";

export interface SendMailParams {
  to: string;
  subject: string;
  text: string;
  html: string;
  attachment?: {
    filename: string;
    content: string; // Base64 encoded string for persistent database storage
  };
}

export async function sendMail({ to, subject, text, html, attachment }: SendMailParams) {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  if (!emailUser || !emailPass) {
    throw new Error("Email configuration (EMAIL_USER or EMAIL_PASS) is missing in .env file.");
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
    text,
    html: html || text,
  };

  if (attachment && attachment.content) {
    const buffer = Buffer.from(attachment.content, "base64");
    mailOptions.attachments = [
      {
        filename: attachment.filename,
        content: buffer,
      },
    ];
  }

  const info = await transporter.sendMail(mailOptions);
  return info.messageId;
}
