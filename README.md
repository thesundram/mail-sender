# Uttam Innovative Solutions - Mail Dispatcher

A high-performance, responsive Next.js application built with TypeScript, Tailwind CSS v3, and Nodemailer. This tool is designed to send personalized pitch emails and brochures to multiple clients simultaneously using a Gmail App Password configuration.

---

## 🚀 Features

- **Multi-Recipient Input**: Type, paste, or separate multiple client emails using `Enter`, commas, or semicolons to dynamically create recipient chips.
- **Sequential Batch Sending**: Sends personalized individual emails to each recipient one-by-one, ensuring clients do not see other recipients in the `To` field.
- **Live Delivery Logs**: Monitor sending status, time, and specific error reports (if any) in real-time.
- **Attachment Support**: Upload company presentations (PDFs, PPTs, brochures) directly from the UI to send as attachments.
- **Quick Template Reset**: Pre-loaded with the official Uttam Innovative Solutions company overview pitch, with an easy-to-use template reset button.
- **Clean Responsive UI**: Designed with a premium dark-theme dashboard, glassmorphism, responsive forms, and custom state loaders.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript (TSX)
- **Styling**: Tailwind CSS v3 (using classic base/components/utilities directives)
- **Mail Service**: Nodemailer (via SMTP using Gmail)

---

## ⚙️ Setup and Installation

### 1. Configure Environment Variables
Create or verify the `.env.local` file in the root directory:

```env
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-gmail-app-password
```

> [!IMPORTANT]
> To send emails via Gmail SMTP, you must use a **Gmail App Password** rather than your regular account password. You can generate one under your Google Account Security settings (ensure 2-Factor Authentication is enabled first).

### 2. Install Dependencies
Run the following command in the root folder to install all packages:

```bash
npm install
```

---

## 🏃 Running the Application

### Development Mode
Start the local Next.js development server:

```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser to access the dashboard.

### Production Build
Build and run the compiled, optimized build:

```bash
npm run build
npm run start
```

---

## 📂 Project Structure

```text
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── send/
│   │   │       └── route.ts     # Nodemailer SMTP API endpoint
│   │   ├── globals.css          # Tailwind CSS global styles
│   │   ├── icon.svg             # Custom geometric favicon logo
│   │   ├── layout.tsx           # Main Root Layout and Metadata
│   │   └── page.tsx             # Interactive compose mail dashboard (React client)
├── .env                         # Gmail credentials
├── tailwind.config.ts           # Tailwind CSS configuration
└── postcss.config.mjs           # PostCSS configuration
```

---

## 📄 License & Credits

© **2026** Designed by **Sundram Pandey**
**Uttam Innovative Solution Pvt. Ltd.**

For support and professional inquiries, please contact the development team at **Uttam Innovative Solution Pvt. Ltd.**
