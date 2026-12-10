
const db = require("../config/database");

// Get all suppliers

exports.getSuppliers = async (req, res) => {
  try {
    const [suppliers] = await db.execute(`
      SELECT
        supplier_id AS id,
        supplier_name AS company,
        contact_person AS contact,
        phone,
        email,
        outstanding_balance AS balance,
        CASE
          WHEN status = 'Inactive' THEN 'On hold'
          ELSE 'Active'
        END AS status
      FROM suppliers
      ORDER BY supplier_id ASC
    `);

    res.status(200).json(suppliers);

  } catch (error) {
    console.error("Get suppliers error:", error);

    res.status(500).json({
      message: "Failed to retrieve suppliers."
    });
  }
};



// Add a new supplier
exports.addSupplier = async (req, res) => {
  try {
    const {
  company,
  contact,
  phone,
  email,
  outstanding_balance
} = req.body;

const balance = Number(outstanding_balance ?? 0);

if (!Number.isFinite(balance) || balance < 0) {
  return res.status(400).json({
    message: "Invalid outstanding balance."
  });
}

    // Validate supplier name
    if (
      typeof company !== "string" ||
      !company.trim()
    ) {
      return res.status(400).json({
        message: "Supplier name is required."
      });
    }

    // Validate optional fields
    if (
      contact !== undefined &&
      contact !== null &&
      typeof contact !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid contact person."
      });
    }

    if (
      phone !== undefined &&
      phone !== null &&
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid phone number."
      });
    }

    if (
      email !== undefined &&
      email !== null &&
      typeof email !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid email address."
      });
    }

    const [result] = await db.execute(
  `
    INSERT INTO suppliers (
      supplier_name,
      contact_person,
      phone,
      email,
      outstanding_balance,
      status
    )
    VALUES (?, ?, ?, ?, ?, 'Active')
  `,
  [
    company.trim(),
    contact?.trim() || null,
    phone?.trim() || null,
    email?.trim() || null,
    balance
  ]
);

    // Retrieve the newly added supplier
    const [newSupplier] = await db.execute(
      `
        
SELECT
  supplier_id AS id,
  supplier_name AS company,
  contact_person AS contact,
  phone,
  email,
  outstanding_balance AS balance,
  CASE
    WHEN status = 'Inactive' THEN 'On hold'
    ELSE 'Active'
  END AS status
FROM suppliers
WHERE supplier_id = ?

      `,
      [result.insertId]
    );

    res.status(201).json({
      message: "Supplier added successfully.",
      supplier: newSupplier[0]
    });

  } catch (error) {
    console.error("Add supplier error:", error);

    res.status(500).json({
      message: "Failed to add supplier."
    });
  }
};


// Get supplier summary
exports.getSupplierSummary = async (req, res) => {
  try {
    // Total and active suppliers
    const [supplierSummary] = await db.execute(`
      SELECT
        COUNT(*) AS totalSuppliers,
        SUM(
          CASE WHEN status = 'Active' THEN 1 ELSE 0 END
        ) AS activeSuppliers
      FROM suppliers
    `);

    // Upcoming pending deliveries
    const [deliverySummary] = await db.execute(`
      SELECT
        COUNT(*) AS upcomingDeliveries
      FROM purchase_orders
      WHERE status = 'Pending'
        AND expected_date >= CURDATE()
    `);

    res.status(200).json({
      totalSuppliers: supplierSummary[0].totalSuppliers || 0,
      activeSuppliers: supplierSummary[0].activeSuppliers || 0,
      upcomingDeliveries: deliverySummary[0].upcomingDeliveries || 0
    });

  } catch (error) {
    console.error("Get supplier summary error:", error);

    res.status(500).json({
      message: "Failed to retrieve supplier summary."
    });
  }
};


module.exports = {
  getSuppliers: exports.getSuppliers,
  addSupplier: exports.addSupplier,
  getSupplierSummary: exports.getSupplierSummary
};
