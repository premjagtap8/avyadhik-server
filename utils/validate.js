// Wording of the consent checkbox on the Contact page.
// The form doesn't send this text, so the server records it.
// If you change the wording in Contact.jsx, change it here too.
export const CONSENT_TEXT =
  "I consent to AVYADHIK Healthcare Group contacting me regarding my enquiry and understand that my information will be used in accordance with the Privacy Policy.";

// Remove control characters, trim spaces, and limit length
function clean(value, maxLength, { multiline = false } = {}) {
  let text = String(value ?? "");

  if (multiline) {
    // Keep line breaks and tabs, remove other control characters
    text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  } else {
    // Single-line fields: no line breaks at all (also blocks email header tricks)
    text = text.replace(/[\u0000-\u001F\u007F]/g, " ");
  }

  return text.trim().slice(0, maxLength);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// After removing spaces, dashes, dots and brackets: optional + and 7 to 15 digits
const MOBILE_PATTERN = /^\+?[0-9]{7,15}$/;

export function validateEnquiry(body) {
  const errors = {};

  // services is an array of strings like "Category: Service"
  const services = Array.isArray(body.services)
    ? body.services
        .slice(0, 50)
        .map((s) => clean(s, 150))
        .filter(Boolean)
    : [];

  const data = {
    name: clean(body.name, 100),
    mobile: clean(body.mobile, 25).replace(/[\s\-().]/g, ""),
    email: clean(body.email, 150).toLowerCase(),
    organisation: clean(body.organisation, 150),
    designation: clean(body.designation, 100),
    city: clean(body.city, 100),
    enquiryType: clean(body.enquiryType, 100),
    services,
    details: clean(body.details, 3000, { multiline: true }),
    preferredContact: clean(body.preferredContact, 50),
    consent: body.consent === true || body.consent === "true",
    consentText: CONSENT_TEXT,
  };

  // Name (required)
  if (data.name.length < 2) {
    errors.name = "Please enter your name.";
  }

  // Mobile (required)
  if (!MOBILE_PATTERN.test(data.mobile)) {
    errors.mobile = "Please enter a valid mobile number.";
  }

  // Email (optional, but must look right if given)
  if (data.email && !EMAIL_PATTERN.test(data.email)) {
    errors.email = "Please enter a valid email address.";
  }

  // Enquiry type (required)
  if (!data.enquiryType) {
    errors.enquiryType = "Please select an enquiry type.";
  }

  // Consent (required)
  if (!data.consent) {
    errors.consent = "Please agree to the consent statement to continue.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, data: null };
  }

  return { errors: null, data };
}