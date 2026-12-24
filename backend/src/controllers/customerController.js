
const db = require("../config/database");

// Get all customers
const getAllCustomers = async (req, res, next) => {
  try {
    const [customers] = await db.query(`
  SELECT
    c.id,
    (SELECT COUNT(*) FROM customers c2 WHERE c2.id <= c.id) AS customer_number,
    c.name,
    c.phone,
    c.email,
    DATE_FORMAT(c.joined_date, '%Y-%m-%d') AS joined_date,
    c.status,
    c.created_at,
    COALESCE(SUM(o.amount), 0) AS total_spent
  FROM customers c
  LEFT JOIN orders o ON o.customer_id = c.id
  GROUP BY c.id
  ORDER BY c.id ASC
`);

    

    res.status(200).json(customers);
  } catch (error) {
    next(error);
  }
};


// Add a new customer
const addCustomer = async (req, res, next) => {
  try {
    const { name, phone, email } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Customer name is required.",
      });
    }

    // Get today's date using Sri Lanka timezone
    const joinedDate = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Colombo",
    });

    const [result] = await db.query(
      `INSERT INTO customers (name, phone, email, joined_date)
       VALUES (?, ?, ?, ?)`,
      [
        name.trim(),
        phone?.trim() || null,
        email?.trim() || null,
        joinedDate,
      ]
    );

    res.status(201).json({
      message: "Customer added successfully.",
      customerId: result.insertId,
    });
  } catch (error) {
    next(error);
  }
};


// Update customer details
const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, email, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Customer name is required.",
      });
    }

    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        message: "Invalid customer status.",
      });
    }

    const [existingCustomer] = await db.query(
      "SELECT id FROM customers WHERE id = ?",
      [id]
    );

    if (existingCustomer.length === 0) {
      return res.status(404).json({
        message: "Customer not found.",
      });
    }

    await db.query(
      `UPDATE customers
       SET name = ?, phone = ?, email = ?, status = ?
       WHERE id = ?`,
      [
        name.trim(),
        phone?.trim() || null,
        email?.trim() || null,
        status,
        id,
      ]
    );

    res.status(200).json({
      message: "Customer updated successfully.",
    });
  } catch (error) {
    next(error);
  }
};


// Delete customer
const deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existingCustomer] = await db.query(
      "SELECT id FROM customers WHERE id = ?",
      [id]
    );

    if (existingCustomer.length === 0) {
      return res.status(404).json({
        message: "Customer not found.",
      });
    }

    await db.query(
      "DELETE FROM customers WHERE id = ?",
      [id]
    );

    res.status(200).json({
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};


module.exports = {
  getAllCustomers,
  addCustomer,
  updateCustomer,
  deleteCustomer,
};
