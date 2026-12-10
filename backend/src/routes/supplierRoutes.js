
const express = require("express");
const router = express.Router();

const {
  getSuppliers,
  addSupplier,
  getSupplierSummary
} = require("../controllers/supplierController");

// Get all suppliers
router.get("/", getSuppliers);

// Get supplier summary
router.get("/summary", getSupplierSummary);

// Add a new supplier
router.post("/", addSupplier);

module.exports = router;
