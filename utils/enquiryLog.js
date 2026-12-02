import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const LOG_FILE = path.join(DATA_DIR, "enquiries.jsonl");

// Adds one line per enquiry to data/enquiries.jsonl.
// Each line is one complete enquiry in JSON format.
export async function saveEnquiry(enquiry) {
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(LOG_FILE, JSON.stringify(enquiry) + "\n", "utf8");
}