require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");

const db = require("./src/config/database");
const authRoutes = require("./src/routes/authRoutes");
const salesRoutes = require("./src/routes/salesRoutes");
const itemRoutes = require("./src/routes/itemRoutes");
const orderRoutes = require("./src/routes/orderRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const app = express();
const customerRoutes = require("./src/routes/customerRoutes");
const settingsRoutes = require("./src/routes/settingsRoutes");
const { startAutomaticBackup } = require("./src/services/backupService");
const reportsRoutes = require("./src/routes/reportsRoutes");
const productRoutes = require("./src/routes/productRoutes");
const inventoryRoutes = require("./src/routes/inventoryRoutes");
const purchaseOrderRoutes = require("./src/routes/purchaseOrderRoutes");

const PORT = Number(process.env.PORT || 5000);
const CLIENT_URL = process.env.CLIENT_URL;

// Validate required environment variables
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error(
    "JWT_SECRET must contain at least 32 characters. Configure it in backend/.env."
  );
}

if (!CLIENT_URL) {
  throw new Error("CLIENT_URL is missing from backend/.env.");
}

console.log("Starting Smart POS backend...");

// Security headers
app.use(helmet());


// Frontend-to-backend communication
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

// Parse JSON request bodies and cookies
app.use(express.json({ limit: "7mb" }));
app.use(cookieParser());

// Rate limiter for login requests
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Please try again later.",
  },
});

// Rate limiter for password-reset requests
const resetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many password-reset requests. Please try again later.",
  },
});

// Health check endpoint
app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");

    return res.status(200).json({
      status: "OK",
      message: "Smart POS backend is running.",
      database: "connected",
    });
  } catch (error) {
    console.error("Health check database error:", error.message);

    return res.status(503).json({
      status: "ERROR",
      message: "The database connection failed.",
      database: "disconnected",
    });
  }
});

// Apply rate limits to authentication endpoints
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/forgot-password", resetRequestLimiter);

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/reports", reportsRoutes);

app.use("/api/dashboard", dashboardRoutes);
app.use("/api/products", productRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/suppliers", require("./src/routes/supplierRoutes"));
app.use("/api/purchase-orders", purchaseOrderRoutes);

// Handle unknown endpoints
app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found.",
  });
});

// Central error handlers
app.use((error, req, res, next) => {
  console.error("Backend error:", error.stack || error.message);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).json({
    message: "An unexpected server error occurred.",
  });
});

// Start the backend after checking MySQL
async function startServer() {
  try {
    console.log("Checking MySQL connection...");

    await db.query("SELECT 1");

    console.log("MySQL connection successful.");

    const server = app.listen(PORT, () => {
      console.log(
        `Smart POS backend running on http://localhost:${PORT}`
      );
      console.log(`Frontend URL: ${CLIENT_URL}`);
      console.log("Backend startup completed successfully.");
    });

    server.on("error", (error) => {
      console.error("HTTP server error:", error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to start Smart POS backend.");
    console.error("Error:", error.message);

    process.exit(1);
  }
}

startServer();