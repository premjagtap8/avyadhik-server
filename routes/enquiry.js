import { Router } from "express";
import { enquiryLimiter } from "../middleware/rateLimit.js";
import { validateEnquiry } from "../utils/validate.js";
import { sendEnquiryEmail, sendConfirmationEmail } from "../utils/mailer.js";
import { saveEnquiry } from "../utils/enquiryLog.js";

const router = Router();

// Must match the hidden honeypot field name in Contact.jsx
const HONEYPOT_FIELD = "company_website";

const SUCCESS_MESSAGE =
  "Thank you. Your enquiry has been received and we will get back to you soon.";

router.post("/", enquiryLimiter, async (req, res) => {
  const body = req.body || {};

  // 1. Honeypot: real visitors never fill this hidden field.
  // Pretend it worked so bots don't learn they were caught.
  if (String(body[HONEYPOT_FIELD] || "").trim() !== "") {
    return res.json({ success: true, message: SUCCESS_MESSAGE });
  }

  // 2. Validate and clean every field on the server
  const { errors, data } = validateEnquiry(body);
  if (errors) {
    return res.status(400).json({
      success: false,
      message: "Please check the highlighted fields and try again.",
      errors,
    });
  }

  // 3. Build the record, including consent details
  const enquiry = {
    ...data,
    receivedAt: new Date().toISOString(),
    sourceWebsite: process.env.SOURCE_WEBSITE || "unknown",
  };

  // 4. Save the backup first, then send the email to the team.
  // They are independent, so one failing does not stop the other.
  let saved = false;
  let emailed = false;

  try {
    await saveEnquiry(enquiry);
    saved = true;
  } catch (err) {
    console.error("Could not save enquiry:", err);
  }

  try {
    await sendEnquiryEmail(enquiry);
    emailed = true;
  } catch (err) {
    console.error("Could not send email:", err);
  }

  // 5. Only show an error if the enquiry was lost completely
  if (!saved && !emailed) {
    return res.status(500).json({
      success: false,
      message: "Sorry, we could not send your enquiry. Please try again later.",
    });
  }

  // 6. Confirmation to the visitor (only if they gave an email).
  // If this fails, the visitor still sees success.
  try {
    await sendConfirmationEmail(enquiry);
  } catch (err) {
    console.error("Could not send confirmation email:", err);
  }

  return res.json({ success: true, message: SUCCESS_MESSAGE });
});

export default router;