import nodemailer from "nodemailer";

let transporter = null;

// Create the mail connection once, the first time it is needed
function getTransporter() {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

// Stop visitor text from being read as HTML in the email
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// The rows shown in the email, in order. Empty values show "Not provided".
function buildRows(enquiry) {
  const services = enquiry.services.length
    ? enquiry.services.join("\n")
    : "";

  return [
    ["Name", enquiry.name],
    ["Mobile", enquiry.mobile],
    ["Email", enquiry.email],
    ["Organisation / Facility", enquiry.organisation],
    ["Designation", enquiry.designation],
    ["City / Location", enquiry.city],
    ["Enquiry Type", enquiry.enquiryType],
    ["Services Required", services],
    ["Requirement Details", enquiry.details],
    ["Preferred Contact", enquiry.preferredContact],
  ].map(([label, value]) => [label, value || "Not provided"]);
}

function buildText(enquiry, rows) {
  const lines = rows.map(([label, value]) => `${label}: ${value}`);
  return [
    "New enquiry received",
    "",
    ...lines,
    "",
    "Consent",
    `Given: ${enquiry.consent ? "Yes" : "No"}`,
    `Statement: ${enquiry.consentText}`,
    `Received: ${formatDate(enquiry.receivedAt)} (IST)`,
    `Source: ${enquiry.sourceWebsite}`,
  ].join("\n");
}

function buildHtml(enquiry, rows) {
  const tableRows = rows
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:8px 12px;border:1px solid #ddd;background:#f6f6f6;font-weight:bold;vertical-align:top;width:200px;">${escapeHtml(label)}</td>
        <td style="padding:8px 12px;border:1px solid #ddd;white-space:pre-wrap;">${escapeHtml(value)}</td>
      </tr>`
    )
    .join("");

  return `
  <div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:640px;">
    <h2 style="margin:0 0 12px;">New enquiry received</h2>
    <table style="border-collapse:collapse;width:100%;">${tableRows}</table>
    <h3 style="margin:20px 0 8px;">Consent</h3>
    <p style="margin:0 0 4px;"><strong>Given:</strong> ${enquiry.consent ? "Yes" : "No"}</p>
    <p style="margin:0 0 4px;"><strong>Statement:</strong> ${escapeHtml(enquiry.consentText)}</p>
    <p style="margin:0 0 4px;"><strong>Received:</strong> ${escapeHtml(formatDate(enquiry.receivedAt))} (IST)</p>
    <p style="margin:0;"><strong>Source:</strong> ${escapeHtml(enquiry.sourceWebsite)}</p>
  </div>`;
}

// Full enquiry email, sent to the team inbox (MAIL_TO)
export async function sendEnquiryEmail(enquiry) {
  const rows = buildRows(enquiry);

  const mail = {
    from: process.env.MAIL_FROM,
    to: process.env.MAIL_TO,
    subject: `New enquiry: ${enquiry.enquiryType} - ${enquiry.name}`,
    text: buildText(enquiry, rows),
    html: buildHtml(enquiry, rows),
  };

  // If the visitor gave an email, replying to this message goes to them
  if (enquiry.email) {
    mail.replyTo = enquiry.email;
  }

  await getTransporter().sendMail(mail);
}

// Short confirmation sent to the visitor. Only used when they gave an email.
export async function sendConfirmationEmail(enquiry) {
  if (!enquiry.email) return;

  const name = escapeHtml(enquiry.name);
  const type = escapeHtml(enquiry.enquiryType);

  const text = [
    `Dear ${enquiry.name},`,
    "",
    "Thank you for contacting AVYADHIK Healthcare Group.",
    `We have received your enquiry (${enquiry.enquiryType}). Our team will review the information and contact you regarding your requirement.`,
    "",
    "If you did not submit this enquiry, you can ignore this email.",
    "",
    "Regards,",
    "AVYADHIK Healthcare Group",
  ].join("\n");

  const html = `
  <div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:560px;">
    <p>Dear ${name},</p>
    <p>Thank you for contacting AVYADHIK Healthcare Group.</p>
    <p>We have received your enquiry (${type}). Our team will review the information and contact you regarding your requirement.</p>
    <p style="color:#666;">If you did not submit this enquiry, you can ignore this email.</p>
    <p>Regards,<br>AVYADHIK Healthcare Group</p>
  </div>`;

  await getTransporter().sendMail({
    from: process.env.MAIL_FROM,
    to: enquiry.email,
    replyTo: process.env.MAIL_TO,
    subject: "We have received your enquiry - AVYADHIK Healthcare Group",
    text,
    html,
  });
}