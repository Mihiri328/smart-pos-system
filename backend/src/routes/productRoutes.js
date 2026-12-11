
const express = require("express");
const router = express.Router();

const {
  getAllItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  getCategories,
  createCategory,
   getTodaySalesRevenue
} = require("../controllers/productController");


// Product routes
router.get("/", getAllItems);
router.get("/categories", getCategories);
router.post("/categories", createCategory);

// Today's sales revenue
router.get("/today-revenue", getTodaySalesRevenue);

router.get("/:id", getItemById);
router.post("/", createItem);
router.put("/:id", updateItem);
router.delete("/:id", deleteItem);


module.exports = router;
