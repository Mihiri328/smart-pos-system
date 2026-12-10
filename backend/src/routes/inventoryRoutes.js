
const express = require("express");
const router = express.Router();

const {
  getInventoryItems,
  updateInventoryItem,
  restockInventoryItems,
  updateSelectedInventoryItems,
  getSalesAnalytics
} = require("../controllers/inventoryController");

// Get all inventory items
router.get("/", getInventoryItems);

// Get sales analytics
router.get("/sales-analytics", getSalesAnalytics);

// Restock low-stock products
router.post("/restock", restockInventoryItems);

// Update selected products
router.put("/batch-update", updateSelectedInventoryItems);

// Update one inventory item
router.put("/:id", updateInventoryItem);

module.exports = router;
