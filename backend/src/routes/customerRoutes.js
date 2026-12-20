
const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authenticate");

const {
  getAllCustomers,
  addCustomer,
  updateCustomer,
  deleteCustomer,
} = require("../controllers/customerController");


// Get all customers
router.get("/", authenticate, getAllCustomers);

// Add customer
router.post("/", authenticate, addCustomer);

// Update customer
router.put("/:id", authenticate, updateCustomer);

// Delete customer
router.delete("/:id", authenticate, deleteCustomer);


module.exports = router;
