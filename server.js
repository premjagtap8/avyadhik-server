import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import enquiryRouter from "./routes/enquiry.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Needed when deployed behind a proxy (Render, Railway, etc.)
// so rate limiting sees the real visitor IP
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Only allow requests from your website
const allowedOrigins = (process.env.ALLOWED_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin(origin, callback) {
      // Allow tools like Postman (no origin) and listed websites
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["POST", "GET"],
  })
);

// Read JSON bodies, with a small size limit
app.use(express.json({ limit: "20kb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Enquiry route
app.use("/api/enquiry", enquiryRouter);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Not found." });
});

// Error handler (also catches CORS errors)
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});