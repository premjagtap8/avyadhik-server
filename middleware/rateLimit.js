import rateLimit from "express-rate-limit";

// Allow 5 enquiries per IP address every 15 minutes
export const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many enquiries from this connection. Please try again in a few minutes.",
  },
});