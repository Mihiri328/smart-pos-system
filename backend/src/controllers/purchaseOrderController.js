const db = require("../config/database");

// Convert database rows into the format used by PurchaseOrder.jsx
const formatOrder = (row, products = []) => ({
  id: row.order_no,
  supplier: row.supplier_name,
  amount: Number(row.total_amount || 0),
  status: row.status,
  orderDate: row.order_date
    ? new Date(row.order_date).toISOString().slice(0, 10)
    : "",
  expectedDate: row.expected_date
    ? new Date(row.expected_date).toISOString().slice(0, 10)
    : "",
  products,
});

// GET /api/purchase-orders/options
// Return active suppliers and available products for the create/edit form.
const getPurchaseOrderOptions = async (req, res) => {
  try {
    const [suppliers] = await db.execute(`
      SELECT supplier_id, supplier_name
      FROM suppliers
      WHERE status = 'Active'
      ORDER BY supplier_name ASC
    `);

    const [items] = await db.execute(`
      SELECT item_id, item_name, unit_cost
      FROM item
      WHERE is_archived = 0
      ORDER BY item_name ASC
    `);

    res.status(200).json({
      suppliers,
      products: items.map((item) => ({
        itemId: item.item_id,
        name: item.item_name,
        price: Number(item.unit_cost || 0),
      })),
    });
  } catch (error) {
    console.error("Purchase Order Options Error:", error);
    res.status(500).json({
      message: "Failed to load suppliers and products.",
    });
  }
};

// GET /api/purchase-orders
const getPurchaseOrders = async (req, res) => {
  try {
    const [orders] = await db.execute(`
      SELECT
        po.purchase_order_id,
        po.order_no,
        po.order_date,
        po.expected_date,
        po.total_amount,
        po.status,
        s.supplier_name
      FROM purchase_orders po
      INNER JOIN suppliers s
        ON po.supplier_id = s.supplier_id
      ORDER BY
  CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(po.order_no, '-', 2), '-', -1) AS UNSIGNED) ASC,
  CAST(SUBSTRING_INDEX(po.order_no, '-', -1) AS UNSIGNED) ASC
    `);

    const [details] = await db.execute(`
      SELECT
  pod.purchase_order_detail_id,
  pod.purchase_order_id,
  pod.item_id,
  i.item_name,
  pod.quantity,
  pod.unit_cost,
  pod.amount
      FROM purchase_order_details pod
      INNER JOIN item i
        ON pod.item_id = i.item_id
      ORDER BY pod.purchase_order_detail_id ASC
    `);

    const result = orders.map((order) => {
      const orderProducts = details
        .filter(
          (detail) =>
            detail.purchase_order_id === order.purchase_order_id
        )
        .map((detail) => ({
  detailId: detail.purchase_order_detail_id,
  itemId: detail.item_id,
  name: detail.item_name,
  qty: Number(detail.quantity),
  price: Number(detail.unit_cost),
}));

      return formatOrder(order, orderProducts);
    });

    res.status(200).json(result);
  } catch (error) {
    console.error("Get Purchase Orders Error:", error);
    res.status(500).json({
      message: "Failed to load purchase orders.",
    });
  }
};

// POST /api/purchase-orders
const createPurchaseOrder = async (req, res) => {
  const connection = await db.getConnection();
  let numberLockAcquired = false;

  try {
    const {
      supplier,
      orderDate,
      expectedDate,
      products,
    } = req.body;

    if (
      !supplier ||
      !orderDate ||
      !expectedDate ||
      !Array.isArray(products) ||
      products.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide all required purchase order details.",
      });
    }

    if (expectedDate < orderDate) {
      return res.status(400).json({
        message: "Expected delivery date cannot be before the order date.",
      });
    }

    await connection.beginTransaction();

    // Prevent two simultaneous requests from generating the same PO number.
    const [lockRows] = await connection.query(
      "SELECT GET_LOCK('smart_pos_purchase_order_number', 10) AS lockStatus"
    );

    if (Number(lockRows[0].lockStatus) !== 1) {
      throw new Error("Could not generate a purchase order number. Please try again.");
    }

    numberLockAcquired = true;

    const [supplierRows] = await connection.execute(
      `SELECT supplier_id
       FROM suppliers
       WHERE supplier_name = ? AND status = 'Active'
       LIMIT 1`,
      [supplier.trim()]
    );

    if (supplierRows.length === 0) {
      throw new Error("Active supplier not found. Please select an active supplier.");
    }

    const supplierId = supplierRows[0].supplier_id;
    const poYear = new Date().getFullYear();
    const poPrefix = `PO-${poYear}-`;

    
const [existingOrders] = await connection.execute(
  `SELECT order_no
   FROM purchase_orders
   WHERE order_no LIKE ?`,
  [`${poPrefix}%`]
);

// Collect all currently used PO numbers for this year.
const usedNumbers = new Set(
  existingOrders
    .map((order) => Number(order.order_no.split("-").pop()))
    .filter((number) => Number.isInteger(number) && number > 0)
);

// Find the smallest available PO number.
let nextNumber = 1;

while (usedNumbers.has(nextNumber)) {
  nextNumber++;
}

const orderNo = `${poPrefix}${String(nextNumber).padStart(3, "0")}`;


    let subtotal = 0;
    const validatedProducts = [];

    for (const product of products) {
      const itemId = Number(product.itemId);
      const quantity = Number(product.qty);

      if (!itemId || !Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Invalid product or quantity.");
      }

      const [itemRows] = await connection.execute(
        `SELECT item_id, item_name, unit_cost
         FROM item
         WHERE item_id = ? AND is_archived = 0
         LIMIT 1`,
        [itemId]
      );

      if (itemRows.length === 0) {
        throw new Error(`Product with ID ${itemId} was not found.`);
      }

      const item = itemRows[0];
      const unitCost = Number(product.price);

      if (!Number.isFinite(unitCost) || unitCost <= 0) {
        throw new Error(`Please enter a valid unit price for ${item.item_name}.`);
      }

      const lineAmount = quantity * unitCost;
      subtotal += lineAmount;

      validatedProducts.push({
        itemId: item.item_id,
        quantity,
        unitCost,
        lineAmount,
      });
    }

    // No tax is added. Total amount is the product subtotal.
    const totalAmount = subtotal;

    await connection.execute(
      `INSERT INTO purchase_orders
       (order_no, supplier_id, order_date, expected_date, total_amount, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [
        orderNo,
        supplierId,
        orderDate,
        expectedDate,
        totalAmount.toFixed(2),
      ]
    );

    const [insertedOrder] = await connection.execute(
      `SELECT purchase_order_id
       FROM purchase_orders
       WHERE order_no = ?
       LIMIT 1`,
      [orderNo]
    );

    const purchaseOrderId = insertedOrder[0].purchase_order_id;

    for (const product of validatedProducts) {
      await connection.execute(
        `INSERT INTO purchase_order_details
         (purchase_order_id, item_id, quantity, received_quantity, unit_cost, amount)
         VALUES (?, ?, ?, 0, ?, ?)`,
        [
          purchaseOrderId,
          product.itemId,
          product.quantity,
          product.unitCost.toFixed(2),
          product.lineAmount.toFixed(2),
        ]
      );
    }

    await connection.commit();

    res.status(201).json({
      message: "Purchase order created successfully.",
      orderNo,
    });
  } catch (error) {
    await connection.rollback();

    console.error("Create Purchase Order Error:", error);

    res.status(400).json({
      message: error.message || "Failed to create purchase order.",
    });
  } finally {
    if (numberLockAcquired) {
      try {
        await connection.query(
          "SELECT RELEASE_LOCK('smart_pos_purchase_order_number')"
        );
      } catch (lockError) {
        console.error("Purchase Order Number Lock Release Error:", lockError);
      }
    }

    connection.release();
  }
};

// PUT /api/purchase-orders/:orderNo
const updatePurchaseOrder = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { orderNo } = req.params;
    const {
      supplier,
      orderDate,
      expectedDate,
      products,
    } = req.body;

    if (
      !supplier ||
      !orderDate ||
      !expectedDate ||
      !Array.isArray(products) ||
      products.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide supplier, dates and at least one product.",
      });
    }

    if (expectedDate < orderDate) {
      return res.status(400).json({
        message: "Expected delivery date cannot be before the order date.",
      });
    }

    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT purchase_order_id, status
       FROM purchase_orders
       WHERE order_no = ?
       FOR UPDATE`,
      [orderNo]
    );

    if (orders.length === 0) {
      throw new Error("Purchase order not found.");
    }

    if (orders[0].status !== "Pending") {
      throw new Error("Only pending purchase orders can be edited.");
    }

    const [supplierRows] = await connection.execute(
      `SELECT supplier_id
       FROM suppliers
       WHERE supplier_name = ? AND status = 'Active'
       LIMIT 1`,
      [supplier.trim()]
    );

    if (supplierRows.length === 0) {
      throw new Error("Active supplier not found. Please select an active supplier.");
    }

    const purchaseOrderId = orders[0].purchase_order_id;
    let subtotal = 0;
    const validatedProducts = [];

    for (const product of products) {
      const itemId = Number(product.itemId);
      const quantity = Number(product.qty);

      if (!itemId || !Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Invalid product or quantity.");
      }

      const [itemRows] = await connection.execute(
        `SELECT item_id, item_name
         FROM item
         WHERE item_id = ? AND is_archived = 0
         LIMIT 1`,
        [itemId]
      );

      if (itemRows.length === 0) {
        throw new Error(`Product with ID ${itemId} was not found.`);
      }

      const unitCost = Number(product.price);

      if (!Number.isFinite(unitCost) || unitCost <= 0) {
        throw new Error(`Please enter a valid unit price for ${itemRows[0].item_name}.`);
      }

      const lineAmount = quantity * unitCost;
      subtotal += lineAmount;

      validatedProducts.push({
        itemId,
        quantity,
        unitCost,
        lineAmount,
      });
    }

    await connection.execute(
      `UPDATE purchase_orders
       SET supplier_id = ?, order_date = ?, expected_date = ?, total_amount = ?
       WHERE purchase_order_id = ?`,
      [
        supplierRows[0].supplier_id,
        orderDate,
        expectedDate,
        subtotal.toFixed(2),
        purchaseOrderId,
      ]
    );

    await connection.execute(
      `DELETE FROM purchase_order_details
       WHERE purchase_order_id = ?`,
      [purchaseOrderId]
    );

    for (const product of validatedProducts) {
      await connection.execute(
        `INSERT INTO purchase_order_details
         (purchase_order_id, item_id, quantity, received_quantity, unit_cost, amount)
         VALUES (?, ?, ?, 0, ?, ?)`,
        [
          purchaseOrderId,
          product.itemId,
          product.quantity,
          product.unitCost.toFixed(2),
          product.lineAmount.toFixed(2),
        ]
      );
    }

    await connection.commit();

    res.status(200).json({
      message: "Purchase order updated successfully.",
    });
  } catch (error) {
    await connection.rollback();

    console.error("Update Purchase Order Error:", error);

    res.status(400).json({
      message: error.message || "Failed to update purchase order.",
    });
  } finally {
    connection.release();
  }
};

// DELETE /api/purchase-orders/:orderNo
const deletePurchaseOrder = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { orderNo } = req.params;

    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT purchase_order_id
       FROM purchase_orders
       WHERE order_no = ?
       FOR UPDATE`,
      [orderNo]
    );

    if (orders.length === 0) {
      throw new Error("Purchase order not found.");
    }

    const purchaseOrderId = orders[0].purchase_order_id;

    await connection.execute(
      `DELETE FROM purchase_order_details
       WHERE purchase_order_id = ?`,
      [purchaseOrderId]
    );

    await connection.execute(
      `DELETE FROM purchase_orders
       WHERE purchase_order_id = ?`,
      [purchaseOrderId]
    );

    await connection.commit();

    res.status(200).json({
      message: "Purchase order deleted successfully.",
    });
  } catch (error) {
    await connection.rollback();

    console.error("Delete Purchase Order Error:", error);

    res.status(400).json({
      message: error.message || "Failed to delete purchase order.",
    });
  } finally {
    connection.release();
  }
};

// PATCH /api/purchase-orders/:orderNo/cancel
const cancelPurchaseOrder = async (req, res) => {
  try {
    const { orderNo } = req.params;

    const [result] = await db.execute(
      `UPDATE purchase_orders
       SET status = 'Cancelled'
       WHERE order_no = ? AND status = 'Pending'`,
      [orderNo]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({
        message: "Purchase order not found or cannot be cancelled.",
      });
    }

    res.status(200).json({
      message: "Purchase order cancelled successfully.",
    });
  } catch (error) {
    console.error("Cancel Purchase Order Error:", error);

    res.status(500).json({
      message: "Failed to cancel purchase order.",
    });
  }
};


// PATCH /api/purchase-orders/:orderNo/receive
const receivePurchaseOrder = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { orderNo } = req.params;

    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT purchase_order_id, status
       FROM purchase_orders
       WHERE order_no = ?
       FOR UPDATE`,
      [orderNo]
    );

    if (orders.length === 0) {
      throw new Error("Purchase order not found.");
    }

    const order = orders[0];

    if (order.status !== "Pending") {
      throw new Error("Only pending purchase orders can be received.");
    }

    // Get product quantity and unit cost from the purchase order.
    const [details] = await connection.execute(
      `SELECT item_id, quantity, received_quantity, unit_cost
       FROM purchase_order_details
       WHERE purchase_order_id = ?`,
      [order.purchase_order_id]
    );

    if (details.length === 0) {
      throw new Error("This purchase order has no products.");
    }

    for (const detail of details) {
      const remainingQuantity =
        Number(detail.quantity) -
        Number(detail.received_quantity || 0);

      if (remainingQuantity > 0) {
        // Update inventory stock AND latest purchase unit cost.
        await connection.execute(
          `UPDATE item
           SET quantity = quantity + ?,
               unit_cost = ?
           WHERE item_id = ?`,
          [
            remainingQuantity,
            Number(detail.unit_cost),
            detail.item_id
          ]
        );
      }

      // Update received quantity in purchase order details.
      await connection.execute(
        `UPDATE purchase_order_details
         SET received_quantity = quantity
         WHERE purchase_order_id = ?
           AND item_id = ?`,
        [order.purchase_order_id, detail.item_id]
      );
    }

    // Mark purchase order as received.
    await connection.execute(
      `UPDATE purchase_orders
       SET status = 'Received',
           received_date = NOW()
       WHERE purchase_order_id = ?`,
      [order.purchase_order_id]
    );

    await connection.commit();

    res.status(200).json({
      message: "Stock received and inventory unit costs updated successfully."
    });

  } catch (error) {
    await connection.rollback();

    console.error("Receive Purchase Order Error:", error);

    res.status(400).json({
      message: error.message || "Failed to receive stock."
    });

  } finally {
    connection.release();
  }
};



// PATCH /api/purchase-orders/:orderNo/unit-prices
// Correct unit prices of received purchase orders only.
const updateReceivedOrderPrices = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { orderNo } = req.params;
    const { products } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      throw new Error("Please provide valid product prices.");
    }

    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT purchase_order_id, status
       FROM purchase_orders
       WHERE order_no = ?
       FOR UPDATE`,
      [orderNo]
    );

    if (orders.length === 0) {
      throw new Error("Purchase order not found.");
    }

    const order = orders[0];

    if (order.status !== "Received") {
      throw new Error("Only received purchase orders can have their prices corrected.");
    }

    let totalAmount = 0;

    for (const product of products) {
      const detailId = Number(product.detailId);
      const unitPrice = Number(product.price);

      if (
        !Number.isInteger(detailId) ||
        detailId <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice <= 0
      ) {
        throw new Error("Please enter valid unit prices.");
      }

      const [details] = await connection.execute(
        `SELECT quantity
         FROM purchase_order_details
         WHERE purchase_order_detail_id = ?
         AND purchase_order_id = ?`,
        [detailId, order.purchase_order_id]
      );

      if (details.length === 0) {
        throw new Error("A purchase order product could not be found.");
      }

      const quantity = Number(details[0].quantity);
      const lineAmount = quantity * unitPrice;

      await connection.execute(
        `UPDATE purchase_order_details
         SET unit_cost = ?, amount = ?
         WHERE purchase_order_detail_id = ?
         AND purchase_order_id = ?`,
        [
          unitPrice.toFixed(2),
          lineAmount.toFixed(2),
          detailId,
          order.purchase_order_id,
        ]
      );

      totalAmount += lineAmount;
    }

    await connection.execute(
      `UPDATE purchase_orders
       SET total_amount = ?
       WHERE purchase_order_id = ?`,
      [totalAmount.toFixed(2), order.purchase_order_id]
    );

    await connection.commit();

    res.status(200).json({
      message: "Received purchase order prices updated successfully.",
    });

  } catch (error) {
    await connection.rollback();

    console.error("Update Received PO Prices Error:", error);

    res.status(400).json({
      message: error.message || "Failed to update received purchase order prices.",
    });

  } finally {
    connection.release();
  }
};


module.exports = {
  getPurchaseOrderOptions,
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
  cancelPurchaseOrder,
  receivePurchaseOrder,
  updateReceivedOrderPrices,
};