
const express = require("express");
const router = express.Router();

const {
  getSuppliers,
  addSupplier,
  getSupplierSummary,
  getSupplierNotifications,
  recordSupplierPayment,
  getSupplierPaymentHistory,
  updateSupplierStatus,
  getRecentStockReceipts,
  getAllStockReceipts
} = require("../controllers/supplierController");

// Get all suppliers
router.get("/", getSuppliers);

// Get supplier summary
router.get("/summary", getSupplierSummary);

// Get supplier notifications
router.get("/notifications", getSupplierNotifications);

// Get supplier payment history
router.get("/:id/payments", getSupplierPaymentHistory);

// Get recent stock receipts
router.get("/stock-receipts/recent", getRecentStockReceipts);

// Get all stock receipts
router.get("/stock-receipts", getAllStockReceipts);

// Record a supplier payment
router.post("/:id/payments", recordSupplierPayment);

// Update supplier status
router.put("/:id/status", updateSupplierStatus);

// Add a new supplier
router.post("/", addSupplier);

module.exports = router;
