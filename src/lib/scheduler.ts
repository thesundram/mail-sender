import fs from "fs";
import path from "path";
import { sendMail } from "./mailer";

export interface ScheduledEmail {
  id: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  scheduledAt: string; // ISO string representing when to send
  attachment?: {
    filename: string;
    content: string; // Base64 string
  };
}

const FILE_PATH = path.join(process.cwd(), "scheduled_emails.json");

// Read from JSON database
export function readQueue(): ScheduledEmail[] {
  if (!fs.existsSync(FILE_PATH)) {
    return [];
  }
  try {
    const data = fs.readFileSync(FILE_PATH, "utf-8");
    return JSON.parse(data) as ScheduledEmail[];
  } catch (err) {
    console.error("Error reading scheduler database file:", err);
    return [];
  }
}

// Write to JSON database
export function writeQueue(queue: ScheduledEmail[]) {
  try {
    fs.writeFileSync(FILE_PATH, JSON.stringify(queue, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing scheduler database file:", err);
  }
}

// Add a scheduled email task
export function addToQueue(email: ScheduledEmail) {
  const queue = readQueue();
  queue.push(email);
  writeQueue(queue);
  console.log(`[Scheduler] Added email to queue for ${email.to} scheduled at ${email.scheduledAt}`);
}

// Cancel a scheduled email task
export function removeFromQueue(id: string): boolean {
  const queue = readQueue();
  const initialLength = queue.length;
  const filtered = queue.filter((item) => item.id !== id);
  if (filtered.length !== initialLength) {
    writeQueue(filtered);
    return true;
  }
  return false;
}

// Process due emails
export async function checkQueueAndSend() {
  const queue = readQueue();
  if (queue.length === 0) return;

  const now = new Date();
  
  // Find all items that are due
  const dueItems = queue.filter((item) => new Date(item.scheduledAt) <= now);
  if (dueItems.length === 0) return;

  console.log(`[Scheduler] Processing ${dueItems.length} due email(s)...`);

  for (const item of dueItems) {
    try {
      console.log(`[Scheduler] Dispatched due email to ${item.to} (Scheduled was: ${item.scheduledAt})`);
      await sendMail({
        to: item.to,
        subject: item.subject,
        text: item.text,
        html: item.html,
        attachment: item.attachment,
      });
      console.log(`[Scheduler] Successfully sent scheduled email to ${item.to}`);
    } catch (err) {
      console.error(`[Scheduler] Failed to send scheduled email to ${item.to}:`, err);
    } finally {
      // Remove from queue regardless of success/fail to prevent infinite loops
      removeFromQueue(item.id);
    }
  }
}

// Declare a global registry to maintain a single interval during development hot-reloads
declare global {
  var schedulerIntervalId: NodeJS.Timeout | undefined;
}

export function startScheduler() {
  if (global.schedulerIntervalId) {
    // Already active
    return;
  }

  console.log("[Scheduler] Background scheduler loop started. Checking every 10 seconds.");
  
  // Run check immediately on load
  checkQueueAndSend().catch(console.error);

  // Set interval to run every 10 seconds
  global.schedulerIntervalId = setInterval(() => {
    checkQueueAndSend().catch((err) => {
      console.error("[Scheduler] Error in background execution:", err);
    });
  }, 10000);
}
