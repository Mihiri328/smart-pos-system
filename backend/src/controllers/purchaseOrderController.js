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
      ORDER BY po.purchase_order_id ASC
    `);

    const [details] = await db.execute(`
      SELECT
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
    res.status(500).json({ message: "Failed to load purchase orders." });
  }
};

// POST /api/purchase-orders
const createPurchaseOrder = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      orderNo,
      supplier,
      orderDate,
      expectedDate,
      products,
    } = req.body;

    if (
      !orderNo ||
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

    const [supplierRows] = await connection.execute(
      `SELECT supplier_id
       FROM suppliers
       WHERE supplier_name = ? AND status = 'Active'
       LIMIT 1`,
      [supplier.trim()]
    );

    if (supplierRows.length === 0) {
      throw new Error("Active supplier not found. Please enter an existing supplier name.");
    }

    const supplierId = supplierRows[0].supplier_id;

    const [existingOrders] = await connection.execute(
      `SELECT purchase_order_id
       FROM purchase_orders
       WHERE order_no = ?
       LIMIT 1`,
      [orderNo.trim()]
    );

    if (existingOrders.length > 0) {
      throw new Error("This purchase order number already exists.");
    }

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
      const unitCost = Number(item.unit_cost);
      const lineAmount = quantity * unitCost;

      subtotal += lineAmount;

      validatedProducts.push({
        itemId: item.item_id,
        quantity,
        unitCost,
        lineAmount,
      });
    }

    // The existing Purchase Order UI applies 11.8% tax.
    const totalAmount = subtotal * 1.118;

    const [insertOrder] = await connection.execute(
      `INSERT INTO purchase_orders
       (order_no, supplier_id, order_date, expected_date, total_amount, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [
        orderNo.trim(),
        supplierId,
        orderDate,
        expectedDate,
        totalAmount.toFixed(2),
      ]
    );

    for (const product of validatedProducts) {
      await connection.execute(
        `INSERT INTO purchase_order_details
         (purchase_order_id, item_id, quantity, received_quantity, unit_cost, amount)
         VALUES (?, ?, ?, 0, ?, ?)`,
        [
          insertOrder.insertId,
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
      orderNo: orderNo.trim(),
    });
  } catch (error) {
    await connection.rollback();
    console.error("Create Purchase Order Error:", error);
    res.status(400).json({ message: error.message || "Failed to create purchase order." });
  } finally {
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

    if (!supplier || !orderDate || !expectedDate) {
      return res.status(400).json({
        message: "Please provide supplier and date details.",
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
      throw new Error("Active supplier not found. Please enter an existing supplier name.");
    }

    const purchaseOrderId = orders[0].purchase_order_id;

    await connection.execute(
      `UPDATE purchase_orders
       SET supplier_id = ?, order_date = ?, expected_date = ?
       WHERE purchase_order_id = ?`,
      [
        supplierRows[0].supplier_id,
        orderDate,
        expectedDate,
        purchaseOrderId,
      ]
    );

    if (Array.isArray(products) && products.length > 0) {
      let subtotal = 0;
      const validatedProducts = [];

      for (const product of products) {
        const itemId = Number(product.itemId);
        const quantity = Number(product.qty);

        if (!itemId || !Number.isFinite(quantity) || quantity <= 0) {
          throw new Error("Invalid product or quantity.");
        }

        const [itemRows] = await connection.execute(
          `SELECT item_id, unit_cost
           FROM item
           WHERE item_id = ? AND is_archived = 0
           LIMIT 1`,
          [itemId]
        );

        if (itemRows.length === 0) {
          throw new Error(`Product with ID ${itemId} was not found.`);
        }

        const unitCost = Number(itemRows[0].unit_cost);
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

      await connection.execute(
        `UPDATE purchase_orders
         SET total_amount = ?
         WHERE purchase_order_id = ?`,
        [(subtotal * 1.118).toFixed(2), purchaseOrderId]
      );
    }

    await connection.commit();

    res.status(200).json({
      message: "Purchase order updated successfully.",
    });
  } catch (error) {
    await connection.rollback();
    console.error("Update Purchase Order Error:", error);
    res.status(400).json({ message: error.message || "Failed to update purchase order." });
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
    res.status(400).json({ message: error.message || "Failed to delete purchase order." });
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
    res.status(500).json({ message: "Failed to cancel purchase order." });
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

    const [details] = await connection.execute(
      `SELECT item_id, quantity, received_quantity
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
        await connection.execute(
          `UPDATE item
           SET quantity = quantity + ?
           WHERE item_id = ?`,
          [remainingQuantity, detail.item_id]
        );
      }

      await connection.execute(
        `UPDATE purchase_order_details
         SET received_quantity = quantity
         WHERE purchase_order_id = ? AND item_id = ?`,
        [order.purchase_order_id, detail.item_id]
      );
    }

    // Update purchase order status and actual received date
    await connection.execute(
      `UPDATE purchase_orders
       SET status = 'Received',
           received_date = NOW()
       WHERE purchase_order_id = ?`,
      [order.purchase_order_id]
    );

    await connection.commit();

    res.status(200).json({
      message: "Stock received and inventory updated successfully.",
    });

  } catch (error) {
    await connection.rollback();

    console.error("Receive Purchase Order Error:", error);

    res.status(400).json({
      message: error.message || "Failed to receive stock.",
    });

  } finally {
    connection.release();
  }
};


module.exports = {
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
  cancelPurchaseOrder,
  receivePurchaseOrder,
};