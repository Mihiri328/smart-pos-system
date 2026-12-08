
const express = require("express");
const router = express.Router();

const {
  getAllItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  getCategories,
  createCategory
} = require("../controllers/productController");

// Product routes
router.get("/", getAllItems);
router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.get("/:id", getItemById);
router.post("/", createItem);
router.put("/:id", updateItem);
router.delete("/:id", deleteItem);

module.exports = router;
