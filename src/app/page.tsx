"use client";

import React, { useState, useRef, useEffect } from "react";

interface SentLog {
  id: string;
  to: string;
  subject: string;
  timestamp: string;
  status: "success" | "error";
  errorDetails?: string;
}

interface ScheduledTask {
  id: string;
  to: string;
  subject: string;
  scheduledAt: string;
  hasAttachment: boolean;
  attachmentName: string | null;
}

const DEFAULT_TEMPLATE = `Dear Sir/Madam,

Greetings from Uttam Innovative Solutions.

We are pleased to introduce our company and share a brief overview of our AI-driven Manufacturing Execution System (MES) and intelligent operational solutions designed for the steel, chemical, cement, and process manufacturing industries.

At Uttam Innovative Solutions, we focus on helping manufacturing organizations improve operational efficiency by up to 25%, reduce unplanned downtime by nearly 30%, reduce scrap generation by up to 15%, and enhance Overall Equipment Effectiveness (OEE), production visibility, quality control, planning, and decision-making through the integration of:

- AI-enabled MES platforms with real-time KPI monitoring
- Production monitoring systems with SCADA integration
- Predictive analytics, IIoT-based reporting, and data visualization
- Process optimization tools using machine learning algorithms
- Digital workflows, ERP connectivity, and operational dashboards
- Machine, PLC, and sensor integration with OPC-UA protocols
- Real-time plant visibility solutions with edge computing capabilities

Our objective is to support industries in their digital transformation journey by enabling smarter, data-driven, and more connected manufacturing operations aligned with Industry 4.0 standards.

We believe there is significant potential for AI-enabled operational intelligence to improve productivity by 15–20%, reduce downtime, optimize processes, improve traceability, and enhance overall plant performance through advanced automation and analytics.

Please find attached our company presentation and website details for your reference. We would be grateful for an opportunity to present our solutions and understand your current operational and digitalization requirements.

We look forward to connecting with you and exploring how Uttam Innovative Solutions can support your organization’s operational excellence initiatives.

Thank you for your time and consideration.

Warm regards,

Praveen Mathur
VP – Marketing & Product Development
Uttam Innovative Solutions (P) Ltd.

📞 +91 96371 30903
🌐 https://uttaminnovativesolutions.in`;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getNextHourDateTimeLocal = () => {
  const d = new Date();
  d.setHours(d.getHours() + 1);
  d.setMinutes(0);
  d.setSeconds(0);
  d.setMilliseconds(0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function Home() {
  const [emails, setEmails] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("Greetings from Uttam Innovative Solutions");
  const [message, setMessage] = useState(DEFAULT_TEMPLATE);
  const [file, setFile] = useState<File | null>(null);

  // Scheduling States
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(getNextHourDateTimeLocal());
  const [scheduledQueue, setScheduledQueue] = useState<ScheduledTask[]>([]);

  // App Control States
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [sentLogs, setSentLogs] = useState<SentLog[]>([]);
  const [activeTab, setActiveTab] = useState<"logs" | "queue">("logs");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch the scheduled queue from backend
  const fetchQueue = async () => {
    try {
      const res = await fetch("/api/schedule");
      if (res.ok) {
        const data = await res.json();
        setScheduledQueue(data.queue || []);
      }
    } catch (err) {
      console.error("Error fetching scheduled queue:", err);
    }
  };

  useEffect(() => {
    fetchQueue();
    // Poll scheduled queue every 20 seconds to keep it fresh
    const timer = setInterval(fetchQueue, 20000);
    return () => clearInterval(timer);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleResetTemplate = () => {
    if (confirm("Are you sure you want to reset the message to the default Uttam Innovative Solutions pitch?")) {
      setMessage(DEFAULT_TEMPLATE);
    }
  };

  const addEmails = (input: string) => {
    const candidates = input.split(/[\s,;]+/);
    const validEmailsToAdd: string[] = [];
    const invalidEmails: string[] = [];

    candidates.forEach((cand) => {
      const trimmed = cand.trim();
      if (!trimmed) return;
      if (EMAIL_REGEX.test(trimmed)) {
        if (!emails.includes(trimmed)) {
          validEmailsToAdd.push(trimmed);
        }
      } else {
        invalidEmails.push(trimmed);
      }
    });

    if (validEmailsToAdd.length > 0) {
      setEmails((prev) => [...prev, ...validEmailsToAdd]);
      setStatus(null);
    }

    if (invalidEmails.length > 0) {
      setStatus({
        type: "error",
        text: `Skipped invalid email formats: ${invalidEmails.join(", ")}`,
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === ";") {
      e.preventDefault();
      if (to.trim()) {
        addEmails(to);
        setTo("");
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData("text");
    if (pastedText) {
      addEmails(pastedText);
      setTo("");
    }
  };

  const handleAddClick = () => {
    if (to.trim()) {
      addEmails(to);
      setTo("");
    }
  };

  const removeEmail = (emailToRemove: string) => {
    setEmails((prev) => prev.filter((e) => e !== emailToRemove));
  };

  const handleCancelSchedule = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this scheduled email?")) return;
    try {
      const res = await fetch(`/api/schedule?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setScheduledQueue((prev) => prev.filter((item) => item.id !== id));
        setStatus({ type: "success", text: "Scheduled email canceled successfully." });
      } else {
        const data = await res.json();
        throw new Error(data.error || "Failed to cancel.");
      }
    } catch (err: any) {
      setStatus({ type: "error", text: err.message || "Could not cancel scheduled task." });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Collect recipients
    let listToSend = [...emails];
    const trimmedInput = to.trim();
    if (trimmedInput) {
      if (EMAIL_REGEX.test(trimmedInput)) {
        if (!listToSend.includes(trimmedInput)) {
          listToSend.push(trimmedInput);
        }
      } else {
        setStatus({
          type: "error",
          text: `The recipient "${trimmedInput}" is not a valid email format. Add it or correct it first.`,
        });
        return;
      }
    }

    if (listToSend.length === 0) {
      setStatus({ type: "error", text: "Please enter at least one valid recipient email." });
      return;
    }

    if (isScheduled) {
      const scheduleTime = new Date(scheduledDate);
      if (scheduleTime <= new Date()) {
        setStatus({ type: "error", text: "Scheduled time must be in the future." });
        return;
      }
    }

    setLoading(true);
    setStatus(null);

    let successCountBatch = 0;
    let failCountBatch = 0;
    const failedEmails: string[] = [];

    const targetUrl = isScheduled ? "/api/schedule" : "/api/send";

    for (let i = 0; i < listToSend.length; i++) {
      const currentEmail = listToSend[i];

      setStatus({
        type: "success",
        text: isScheduled
          ? `Scheduling email for ${currentEmail} (${i + 1} of ${listToSend.length})...`
          : `Sending email to ${currentEmail} (${i + 1} of ${listToSend.length})...`,
      });

      try {
        const formData = new FormData();
        formData.append("to", currentEmail);
        formData.append("subject", subject.trim());
        formData.append("text", message);
        formData.append("html", message.replace(/\n/g, "<br>"));
        if (file) {
          formData.append("attachment", file);
        }
        if (isScheduled) {
          formData.append("scheduledAt", new Date(scheduledDate).toISOString());
        }

        const res = await fetch(targetUrl, {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (res.ok) {
          successCountBatch++;

          if (!isScheduled) {
            // For direct emails, log delivery status in session logs
            const newLog: SentLog = {
              id: data.messageId || Math.random().toString(),
              to: currentEmail,
              subject: subject.trim(),
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              status: "success",
            };
            setSentLogs((prev) => [newLog, ...prev]);
          }
        } else {
          throw new Error(data.error || "Failed.");
        }
      } catch (err: any) {
        console.error(err);
        failCountBatch++;
        failedEmails.push(currentEmail);

        if (!isScheduled) {
          const newLog: SentLog = {
            id: Math.random().toString(),
            to: currentEmail,
            subject: subject.trim(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            status: "error",
            errorDetails: err.message || "Error during dispatch.",
          };
          setSentLogs((prev) => [newLog, ...prev]);
        }
      }
    }

    if (isScheduled) {
      if (failCountBatch === 0) {
        setStatus({
          type: "success",
          text: `Successfully scheduled ${successCountBatch} email(s) for ${new Date(scheduledDate).toLocaleString()}!`,
        });
        setEmails([]);
        setTo("");
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setActiveTab("queue");
        fetchQueue();
      } else {
        setStatus({
          type: "error",
          text: `Scheduled ${successCountBatch} successfully, but failed to schedule for ${failCountBatch} address(es).`,
        });
        setEmails(failedEmails);
      }
    } else {
      if (failCountBatch === 0) {
        setStatus({
          type: "success",
          text: `All ${successCountBatch} emails sent successfully!`,
        });
        setEmails([]);
        setTo("");
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setStatus({
          type: "error",
          text: `Sent ${successCountBatch} successfully, but failed to send to ${failCountBatch} address(es).`,
        });
        setEmails(failedEmails);
      }
    }

    setLoading(false);
  };

  const totalSent = sentLogs.length;
  const successCount = sentLogs.filter((log) => log.status === "success").length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-900">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-cyan-500/20">
              U
            </div>
            <div>
              <h1 className="font-bold text-md text-white tracking-wide leading-none">Uttam Innovative Solutions</h1>
              <span className="text-xs text-slate-400">Marketing Mail Dispatcher</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
              API Node Active
            </span>
          </div>
        </div>
      </header>

      {/* Main Panel */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Form (2/3 width on desktop) */}
        <section className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm shadow-xl relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>Compose Pitch Email</span>
              </h2>
              <button
                type="button"
                onClick={handleResetTemplate}
                className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-500/30"
              >
                Reset Template
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Recipient Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label htmlFor="recipient" className="block text-sm font-semibold text-slate-300">
                    Recipient Email(s) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Press enter, comma, or paste multiple
                  </span>
                </div>

                {/* Custom multi-email input container */}
                <div className="space-y-3">
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      id="recipient"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onPaste={handlePaste}
                      placeholder="e.g. client@company.com (press Enter/Comma to add)"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddClick}
                      className="absolute right-2 p-1.5 text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 hover:border-cyan-500/30 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      title="Add Recipient"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>

                  {/* Render chips of added emails */}
                  {emails.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-slate-950/80 border border-slate-800/80 rounded-xl max-h-40 overflow-y-auto">
                      {emails.map((email, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 transition-all"
                        >
                          <span className="truncate max-w-[200px]" title={email}>{email}</span>
                          <button
                            type="button"
                            onClick={() => removeEmail(email)}
                            className="text-slate-500 hover:text-slate-300 transition-colors focus:outline-none"
                            title="Remove recipient"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setEmails([])}
                        className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 rounded hover:bg-rose-500/10 transition-all focus:outline-none"
                      >
                        Clear All
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Subject Input */}
              <div className="space-y-2">
                <label htmlFor="subject" className="block text-sm font-semibold text-slate-300">
                  Subject Line
                </label>
                <input
                  type="text"
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Email Subject"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-sm"
                />
              </div>

              {/* Message Input */}
              <div className="space-y-2">
                <label htmlFor="message" className="block text-sm font-semibold text-slate-300">
                  Message Body
                </label>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={12}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all font-mono text-xs sm:text-sm leading-relaxed"
                />
              </div>

              {/* File Attachment Input */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-300">
                  Attachment (Optional, e.g. Company Presentation PDF)
                </label>
                <div
                  className={`border-2 border-dashed rounded-xl p-4 transition-all flex flex-col items-center justify-center cursor-pointer ${file
                    ? "border-cyan-500/50 bg-cyan-950/10"
                    : "border-slate-800 hover:border-slate-700 bg-slate-950/40"
                    }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <svg
                    className={`w-8 h-8 mb-2 ${file ? "text-cyan-400 animate-pulse" : "text-slate-500"}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                    />
                  </svg>
                  {file ? (
                    <div className="text-center">
                      <p className="text-sm font-medium text-cyan-300">{file.name}</p>
                      <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <p className="text-sm text-slate-300">Click to upload file</p>
                      <p className="text-xs text-slate-500">Attach brochures, PDFs, or PPTs</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Scheduling Panel Toggles */}
              <div className="border border-slate-800 rounded-xl p-4 bg-slate-950/30 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">Schedule Email Sending</h4>
                    <p className="text-xs text-slate-500">Hold delivery until a specific date and time</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsScheduled(!isScheduled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isScheduled ? "bg-cyan-500" : "bg-slate-800"
                      }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isScheduled ? "translate-x-5" : "translate-x-0"
                        }`}
                    />
                  </button>
                </div>

                {isScheduled && (
                  <div className="space-y-2 pt-2 border-t border-slate-800/80 animate-fade-in">
                    <label htmlFor="scheduledAt" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Send Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      id="scheduledAt"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-sm w-full"
                    />
                  </div>
                )}
              </div>

              {/* Status Alert Banner */}
              {status && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${status.type === "success"
                    ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300 animate-fade-in"
                    : "bg-rose-950/20 border-rose-500/30 text-rose-300 animate-fade-in"
                    }`}
                >
                  <span className="font-bold shrink-0">
                    {status.type === "success" ? "✓" : "⚠"}
                  </span>
                  <p className="text-sm leading-relaxed">{status.text}</p>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-4 rounded-xl font-semibold text-white tracking-wide transition-all shadow-lg flex items-center justify-center gap-2 ${loading
                  ? "bg-slate-800 cursor-not-allowed border border-slate-700"
                  : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 active:scale-[0.99] shadow-cyan-500/10 cursor-pointer"
                  }`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>{isScheduled ? "Scheduling Pitch..." : "Sending Pitch..."}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    <span>
                      {isScheduled
                        ? `Schedule ${emails.length > 0 ? emails.length : 1} Email${(emails.length > 1 || emails.length === 0) ? "s" : ""}`
                        : emails.length > 0
                          ? `Send to ${emails.length} Recipient${emails.length > 1 ? "s" : ""}`
                          : "Send Pitch Email"}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>
        </section>

        {/* Right Column: Statistics & Logs/Queue Tabs (1/3 width on desktop) */}
        <section className="space-y-6">
          {/* Stats Widget */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm shadow-xl">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Dispatcher Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
                <span className="text-2xl font-bold text-white block">{totalSent}</span>
                <span className="text-xs text-slate-500">Emails Attempted</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
                <span className="text-2xl font-bold text-emerald-400 block">{successCount}</span>
                <span className="text-xs text-slate-500">Successfully Sent</span>
              </div>
            </div>
          </div>

          {/* Activity Logs & Queue Tabs */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm shadow-xl flex flex-col h-[525px]">
            {/* Tabs Selector Header */}
            <div className="flex border-b border-slate-800 mb-4 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab("logs")}
                className={`flex-1 text-xs font-semibold uppercase tracking-wider pb-2 border-b-2 text-center transition-all ${activeTab === "logs"
                  ? "border-cyan-500 text-white font-bold"
                  : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
              >
                Delivery Log
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("queue")}
                className={`flex-1 text-xs font-semibold uppercase tracking-wider pb-2 border-b-2 text-center transition-all relative ${activeTab === "queue"
                  ? "border-cyan-500 text-white font-bold"
                  : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
              >
                Scheduled Queue
                {scheduledQueue.length > 0 && (
                  <span className="absolute top-0 right-3 bg-cyan-500 text-slate-950 font-bold text-[9px] w-4.5 h-4.5 flex items-center justify-center rounded-full">
                    {scheduledQueue.length}
                  </span>
                )}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
              {/* RENDERING DELIVERY LOG TAB */}
              {activeTab === "logs" && (
                sentLogs.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                    <svg className="w-10 h-10 mb-2 stroke-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-xs font-medium">No activity log yet</p>
                    <p className="text-[10px] text-slate-600 mt-1">Sent emails will appear here in real-time</p>
                  </div>
                ) : (
                  sentLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`p-3.5 rounded-xl border transition-all text-xs ${log.status === "success"
                        ? "bg-slate-950/80 border-slate-800 hover:border-emerald-500/20"
                        : "bg-rose-950/10 border-rose-900/20 hover:border-rose-950"
                        }`}
                    >
                      <div className="flex justify-between items-start gap-2 mb-1.5">
                        <span className="font-semibold text-slate-200 truncate max-w-[150px]" title={log.to}>
                          {log.to}
                        </span>
                        <span className="text-[10px] text-slate-500 shrink-0">{log.timestamp}</span>
                      </div>
                      <p className="text-slate-400 truncate mb-2" title={log.subject}>
                        {log.subject}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${log.status === "success" ? "bg-emerald-400 shadow-sm shadow-emerald-400/50" : "bg-rose-500 animate-ping"
                            }`}
                        />
                        <span className={`text-[10px] font-semibold ${log.status === "success" ? "text-emerald-400" : "text-rose-400"}`}>
                          {log.status === "success" ? "Delivered" : "Failed"}
                        </span>
                      </div>
                      {log.errorDetails && (
                        <p className="text-[10px] text-rose-300 mt-2 bg-rose-950/20 p-2 rounded-lg border border-rose-900/30 overflow-x-auto whitespace-pre-wrap">
                          {log.errorDetails}
                        </p>
                      )}
                    </div>
                  ))
                )
              )}

              {/* RENDERING SCHEDULED QUEUE TAB */}
              {activeTab === "queue" && (
                scheduledQueue.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                    <svg className="w-10 h-10 mb-2 stroke-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-xs font-medium">Queue is empty</p>
                    <p className="text-[10px] text-slate-600 mt-1">Scheduled emails waiting to be dispatched will appear here</p>
                  </div>
                ) : (
                  scheduledQueue.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border bg-slate-950/80 border-slate-800 hover:border-cyan-500/20 transition-all text-xs relative group"
                    >
                      <div className="flex justify-between items-start gap-2 mb-1.5">
                        <span className="font-semibold text-slate-200 truncate max-w-[155px]" title={item.to}>
                          {item.to}
                        </span>
                        <span className="text-[9px] font-semibold text-cyan-400 bg-cyan-950/40 border border-cyan-800/30 rounded px-1.5 py-0.5 shrink-0">
                          Scheduled
                        </span>
                      </div>
                      <p className="text-slate-400 truncate mb-2" title={item.subject}>
                        {item.subject}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-900">
                        <div className="text-[10px] text-slate-500 flex items-center gap-1">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>{new Date(item.scheduledAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCancelSchedule(item.id)}
                          className="text-[10px] font-semibold text-rose-400 hover:text-rose-300 transition-colors py-1 px-2 rounded hover:bg-rose-500/10 focus:outline-none"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} Uttam Innovative Solutions Pvt. Ltd. | All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
