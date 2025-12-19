import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

import draftRoutes from "./routes/drafts.js";
import propRoutes from "./routes/props.js";
import postRoutes from "./routes/posts.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Use IPv4 localhost to avoid Windows ::1 issues
const MONGODB_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/draftsandprops";

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/drafts", draftRoutes);
app.use("/api/props", propRoutes);
app.use("/api/posts", postRoutes);

// 404 handler for API
app.use((req, res) => {
  res.status(404).json({ error: { message: "Not Found" } });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.stack || err.message}`);
  res.status(err.status || 500).json({
    error: {
      message: err.message || "Internal Server Error",
    },
  });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB connected:", MONGODB_URI);
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    // Since you want DB-backed behavior, fail fast if DB is not available.
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

start();
