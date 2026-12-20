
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



// Get supplier notifications
exports.getSupplierNotifications = async (req, res) => {
  try {
    const notifications = [];

    // 1. Unpaid supplier payments
    const [unpaidSuppliers] = await db.execute(`
      SELECT
        supplier_id,
        supplier_name,
        outstanding_balance
      FROM suppliers
      WHERE outstanding_balance > 0
        AND status = 'Active'
      ORDER BY outstanding_balance DESC
    `);

    unpaidSuppliers.forEach((supplier) => {
      notifications.push({
        id: `payment-${supplier.supplier_id}`,
        type: "payment",
        title: "Unpaid Supplier Payment",
        message: `${supplier.supplier_name} has an outstanding payment of Rs. ${Number(
          supplier.outstanding_balance
        ).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}.`,
        amount: Number(supplier.outstanding_balance),
      });
    });

    // 2. Overdue deliveries
    const [overdueDeliveries] = await db.execute(`
      SELECT
        po.supplier_id,
        s.supplier_name,
        po.expected_date,
        COUNT(*) AS overdueOrders
      FROM purchase_orders po
      INNER JOIN suppliers s
        ON po.supplier_id = s.supplier_id
      WHERE po.status = 'Pending'
        AND po.expected_date < CURDATE()
      GROUP BY
        po.supplier_id,
        s.supplier_name,
        po.expected_date
      ORDER BY po.expected_date ASC
    `);

    overdueDeliveries.forEach((delivery) => {
      notifications.push({
        id: `delivery-${delivery.supplier_id}-${delivery.expected_date}`,
        type: "delivery",
        title: "Overdue Delivery",
        message: `${delivery.supplier_name} has ${delivery.overdueOrders} overdue ${
          Number(delivery.overdueOrders) === 1
            ? "delivery"
            : "deliveries"
        }. Expected date: ${new Date(
          delivery.expected_date
        ).toLocaleDateString("en-GB")}.`,
      });
    });

    res.status(200).json({
      count: notifications.length,
      notifications,
    });

  } catch (error) {
    console.error("Get supplier notifications error:", error);

    res.status(500).json({
      message: "Failed to retrieve supplier notifications.",
    });
  }
};



// Record a supplier payment
exports.recordSupplierPayment = async (req, res) => {
  let connection;

  try {
    const supplierId = Number(req.params.id);

    const {
      amount,
      payment_date,
      payment_method,
      reference_number
    } = req.body;

    const paymentAmount = Number(amount);

    // Validate supplier ID
    if (!Number.isInteger(supplierId) || supplierId <= 0) {
      return res.status(400).json({
        message: "Invalid supplier ID."
      });
    }

    // Validate payment amount
    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(amount))
    ) {
      return res.status(400).json({
        message: "Enter a valid payment amount."
      });
    }

    // Validate payment date
    if (
      typeof payment_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(payment_date) ||
      !Number.isFinite(Date.parse(payment_date + "T00:00:00Z")) ||
      new Date(payment_date + "T00:00:00Z")
        .toISOString().slice(0, 10) !== payment_date
    ) {
      return res.status(400).json({
        message: "Enter a valid payment date."
      });
    }

    // Validate payment method
    const validMethods = [
      "Cash",
      "Bank Transfer",
      "Cheque"
    ];

    if (!validMethods.includes(payment_method)) {
      return res.status(400).json({
        message: "Invalid payment method."
      });
    }

    // Validate optional reference number
    if (
      reference_number !== undefined &&
      reference_number !== null &&
      typeof reference_number !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid reference number."
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    // Get supplier and lock the row during payment
    const [suppliers] = await connection.execute(
      `
        SELECT
          supplier_id,
          supplier_name,
          outstanding_balance
        FROM suppliers
        WHERE supplier_id = ?
        FOR UPDATE
      `,
      [supplierId]
    );

    if (suppliers.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    const supplier = suppliers[0];
    const currentBalance = Number(supplier.outstanding_balance);

    // Prevent payment exceeding outstanding balance
    if (paymentAmount > currentBalance) {
      await connection.rollback();

      return res.status(400).json({
        message: "Payment amount cannot exceed the outstanding balance.",
        outstanding_balance: currentBalance
      });
    }

    const newBalance = Number(
      (currentBalance - paymentAmount).toFixed(2)
    );

    // Save payment history
    const [paymentResult] = await connection.execute(
      `
        INSERT INTO supplier_payments (
          supplier_id,
          amount,
          payment_date,
          payment_method,
          reference_number
        )
        VALUES (?, ?, ?, ?, ?)
      `,
      [
        supplierId,
        paymentAmount,
        payment_date,
        payment_method,
        reference_number?.trim() || null
      ]
    );

    // Update supplier outstanding balance
    await connection.execute(
      `
        UPDATE suppliers
        SET outstanding_balance = ?
        WHERE supplier_id = ?
      `,
      [newBalance, supplierId]
    );

    await connection.commit();

    res.status(201).json({
      message: "Supplier payment recorded successfully.",
      payment_id: paymentResult.insertId,
      supplier_id: supplierId,
      supplier_name: supplier.supplier_name,
      paid_amount: paymentAmount,
      previous_balance: currentBalance,
      outstanding_balance: newBalance
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Record supplier payment error:", error);

    res.status(500).json({
      message: "Failed to record supplier payment."
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// Get supplier payment history
exports.getSupplierPaymentHistory = async (req, res) => {
  try {
    const supplierId = Number(req.params.id);

    if (!Number.isInteger(supplierId) || supplierId <= 0) {
      return res.status(400).json({
        message: "Invalid supplier ID."
      });
    }

    const [suppliers] = await db.execute(
      `
        SELECT supplier_id
        FROM suppliers
        WHERE supplier_id = ?
      `,
      [supplierId]
    );

    if (suppliers.length === 0) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    const [payments] = await db.execute(
      `
        SELECT
          payment_id,
          supplier_id,
          amount,
          payment_date,
          payment_method,
          reference_number,
          created_date
        FROM supplier_payments
        WHERE supplier_id = ?
        ORDER BY payment_date DESC, payment_id DESC
      `,
      [supplierId]
    );

    res.status(200).json(payments);

  } catch (error) {
    console.error("Get supplier payment history error:", error);

    res.status(500).json({
      message: "Failed to retrieve supplier payment history."
    });
  }
};

// Update supplier status
exports.updateSupplierStatus = async (req, res) => {
  try {
    const supplierId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(supplierId) || supplierId <= 0) {
      return res.status(400).json({
        message: "Invalid supplier ID."
      });
    }

    if (!["Active", "On hold"].includes(status)) {
      return res.status(400).json({
        message: "Invalid supplier status."
      });
    }

    const databaseStatus = status === "On hold" ? "Inactive" : "Active";

    const [result] = await db.execute(
      `UPDATE suppliers
       SET status = ?
       WHERE supplier_id = ?`,
      [databaseStatus, supplierId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    res.status(200).json({
      message: "Supplier status updated successfully.",
      status
    });

  } catch (error) {
    console.error("Update supplier status error:", error);

    res.status(500).json({
      message: "Failed to update supplier status."
    });
  }
};


// Get recent stock receipts
exports.getRecentStockReceipts = async (req, res) => {
  try {
    const [receipts] = await db.execute(`
      SELECT
        po.purchase_order_id,
        po.order_no,
        po.received_date,
        s.supplier_name,
        SUM(
          pod.received_quantity * pod.unit_cost
        ) AS received_amount

      FROM purchase_orders po

      INNER JOIN suppliers s
        ON po.supplier_id = s.supplier_id

      INNER JOIN purchase_order_details pod
        ON po.purchase_order_id = pod.purchase_order_id

      WHERE po.status = 'Received'
        AND po.received_date IS NOT NULL
        AND pod.received_quantity > 0

      GROUP BY
        po.purchase_order_id,
        po.order_no,
        po.received_date,
        s.supplier_name

      ORDER BY po.received_date DESC,
               po.purchase_order_id DESC

      LIMIT 3
    `);

    res.status(200).json(receipts);

  } catch (error) {
    console.error("Get recent stock receipts error:", error);

    res.status(500).json({
      message: "Failed to retrieve recent stock receipts."
    });
  }
};


// Get all stock receipts
exports.getAllStockReceipts = async (req, res) => {
  try {
    const [receipts] = await db.execute(`
      SELECT
        po.purchase_order_id,
        po.order_no,
        po.received_date,
        s.supplier_name,
        SUM(
          pod.received_quantity * pod.unit_cost
        ) AS received_amount

      FROM purchase_orders po

      INNER JOIN suppliers s
        ON po.supplier_id = s.supplier_id

      INNER JOIN purchase_order_details pod
        ON po.purchase_order_id = pod.purchase_order_id

      WHERE po.status = 'Received'
        AND po.received_date IS NOT NULL
        AND pod.received_quantity > 0

      GROUP BY
        po.purchase_order_id,
        po.order_no,
        po.received_date,
        s.supplier_name

      ORDER BY po.received_date DESC,
               po.purchase_order_id DESC
    `);

    res.status(200).json(receipts);

  } catch (error) {
    console.error("Get all stock receipts error:", error);

    res.status(500).json({
      message: "Failed to retrieve stock receipts."
    });
  }
};



module.exports = {
  getSuppliers: exports.getSuppliers,
  addSupplier: exports.addSupplier,
  getSupplierSummary: exports.getSupplierSummary,
  getSupplierNotifications: exports.getSupplierNotifications,
  recordSupplierPayment: exports.recordSupplierPayment,
  getSupplierPaymentHistory: exports.getSupplierPaymentHistory,
  updateSupplierStatus: exports.updateSupplierStatus,
  getRecentStockReceipts: exports.getRecentStockReceipts,
  getAllStockReceipts: exports.getAllStockReceipts
};

