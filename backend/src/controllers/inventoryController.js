
const db = require("../config/database");

// Get all inventory items
exports.getInventoryItems = async (req, res) => {
  try {
    const [items] = await db.execute(`
      SELECT
        item_id AS id,
        product_code,
        item_name AS name,
        category,
        unit,
        unit_cost AS cost,
        unit_price AS price,
        quantity AS stock
      FROM item
      WHERE is_archived = 0
      ORDER BY item_id ASC
    `);

    res.status(200).json(items);
  } catch (error) {
    console.error("Get inventory items error:", error);
    res.status(500).json({
      message: "Failed to retrieve inventory items."
    });
  }
};


// Update inventory item
exports.updateInventoryItem = async (req, res) => {
  try {
    const { id } = req.params;
const { cost, price, stock, category } = req.body;

    // Validate item ID
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: "Invalid product ID."
      });
    }

    // Validate Unit Cost
    if (
      cost !== undefined &&
      (cost === "" || !Number.isFinite(Number(cost)) || Number(cost) < 0)
    ) {
      return res.status(400).json({
        message: "Unit Cost must be a valid non-negative number."
      });
    }

    // Validate Unit Price
if (
  price !== undefined &&
  (price === "" || !Number.isFinite(Number(price)) || Number(price) < 0)
) {
  return res.status(400).json({
    message: "Unit Price must be a valid non-negative number."
  });
}

    // Validate Stock
    if (
      stock !== undefined &&
      (stock === "" || !Number.isInteger(Number(stock)) || Number(stock) < 0)
    ) {
      return res.status(400).json({
        message: "Stock must be a valid non-negative whole number."
      });
    }

    const updates = [];
    const values = [];

    if (price !== undefined) {
  updates.push("unit_price = ?");
  values.push(Number(price));
}

    if (stock !== undefined) {
      updates.push("quantity = ?");
      values.push(Number(stock));
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({
          message: "Category cannot be empty."
        });
      }

      updates.push("category = ?");
      values.push(category.trim());
    }

    if (updates.length === 0) {
      return res.status(400).json({
        message: "No inventory fields provided for update."
      });
    }

    values.push(Number(id));

    const sql = `
      UPDATE item
      SET ${updates.join(", ")}
      WHERE item_id = ? AND is_archived = 0
    `;

    const [result] = await db.execute(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Inventory item not found."
      });
    }

    // Return the updated inventory item
    const [updatedItems] = await db.execute(
      `
        SELECT
          item_id AS id,
          product_code,
          item_name AS name,
          category,
          unit,
          unit_cost AS cost,
          unit_price AS price,
          quantity AS stock
        FROM item
        WHERE item_id = ? AND is_archived = 0
      `,
      [Number(id)]
    );

    res.status(200).json({
      message: "Inventory item updated successfully.",
      item: updatedItems[0]
    });

  } catch (error) {
    console.error("Update inventory item error:", error);
    res.status(500).json({
      message: "Failed to update inventory item."
    });
  }
};



// Restock low-stock and out-of-stock products
exports.restockInventoryItems = async (req, res) => {
  try {
    const { quantity } = req.body;

    // Validate quantity
    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      return res.status(400).json({
        message: "Quantity must be a positive whole number."
      });
    }

    // Find products that need restocking
    const [lowStockItems] = await db.execute(`
      SELECT item_id
      FROM item
      WHERE is_archived = 0
        AND quantity <= 40
    `);

    if (lowStockItems.length === 0) {
      return res.status(200).json({
        message: "No products require restocking.",
        items: []
      });
    }

    const itemIds = lowStockItems.map((item) => item.item_id);
    const placeholders = itemIds.map(() => "?").join(",");

    // Add the entered quantity to each low-stock product
    await db.execute(
      `
        UPDATE item
        SET quantity = quantity + ?
        WHERE item_id IN (${placeholders})
          AND is_archived = 0
      `,
      [Number(quantity), ...itemIds]
    );

    // Return updated products
    const [updatedItems] = await db.execute(
      `
        SELECT
          item_id AS id,
          product_code,
          item_name AS name,
          category,
          unit,
          unit_cost AS cost,
          unit_price AS price,
          quantity AS stock
        FROM item
        WHERE item_id IN (${placeholders})
          AND is_archived = 0
      `,
      itemIds
    );

    return res.status(200).json({
      message: "Inventory restocked successfully.",
      updatedCount: updatedItems.length,
      items: updatedItems
    });

  } catch (error) {
    console.error("Restock inventory error:", error);

    return res.status(500).json({
      message: "Failed to restock inventory."
    });
  }
};


// Update selected inventory products
exports.updateSelectedInventoryItems = async (req, res) => {
  try {
    const { ids, stock, category } = req.body;

    // Validate selected product IDs
    if (
      !Array.isArray(ids) ||
      ids.length === 0 ||
      ids.some(
        (id) => !Number.isInteger(Number(id)) || Number(id) <= 0
      )
    ) {
      return res.status(400).json({
        message: "Please provide valid product IDs."
      });
    }

    // Validate stock if provided
    if (
      stock !== undefined &&
      (
        stock === "" ||
        !Number.isInteger(Number(stock)) ||
        Number(stock) < 0
      )
    ) {
      return res.status(400).json({
        message: "Stock must be a valid non-negative whole number."
      });
    }

    // Validate category if provided
    if (
      category !== undefined &&
      (typeof category !== "string" || !category.trim())
    ) {
      return res.status(400).json({
        message: "Category cannot be empty."
      });
    }

    const updates = [];
    const values = [];

    if (stock !== undefined) {
      updates.push("quantity = ?");
      values.push(Number(stock));
    }

    if (category !== undefined) {
      updates.push("category = ?");
      values.push(category.trim());
    }

    if (updates.length === 0) {
      return res.status(400).json({
        message: "Please provide a category or stock quantity to update."
      });
    }

    const placeholders = ids.map(() => "?").join(",");

    // Update selected products
    await db.execute(
      `
        UPDATE item
        SET ${updates.join(", ")}
        WHERE item_id IN (${placeholders})
          AND is_archived = 0
      `,
      [...values, ...ids.map(Number)]
    );

    // Return updated products
    const [updatedItems] = await db.execute(
      `
        SELECT
          item_id AS id,
          product_code,
          item_name AS name,
          category,
          unit,
          unit_cost AS cost,
          unit_price AS price,
          quantity AS stock
        FROM item
        WHERE item_id IN (${placeholders})
          AND is_archived = 0
      `,
      ids.map(Number)
    );

    return res.status(200).json({
      message: "Selected products updated successfully.",
      updatedCount: updatedItems.length,
      items: updatedItems
    });

  } catch (error) {
    console.error("Batch inventory update error:", error);

    return res.status(500).json({
      message: "Failed to update selected products."
    });
  }
};

// GET: Retrieve sales analytics for Inventory charts
const getSalesAnalytics = async (req, res) => {
    try {
        // Sales by Category
        const categoryQuery = `
            SELECT
                i.category,
                SUM(od.amount) AS total_sales
            FROM order_detail od
            INNER JOIN orders o
                ON od.order_id = o.order_id
            INNER JOIN item i
                ON od.item_id = i.item_id
            GROUP BY i.category
            ORDER BY total_sales DESC
        `;

        const [salesByCategory] = await db.execute(categoryQuery);

        // Monthly Sales by Category
        const monthlyQuery = `
            SELECT
                DATE_FORMAT(o.date, '%Y-%m') AS month,
                i.category,
                SUM(od.amount) AS total_sales
            FROM orders o
            INNER JOIN order_detail od
                ON o.order_id = od.order_id
            INNER JOIN item i
                ON od.item_id = i.item_id
            GROUP BY
                DATE_FORMAT(o.date, '%Y-%m'),
                i.category
            ORDER BY
                month,
                i.category
        `;

        const [monthlySales] = await db.execute(monthlyQuery);

        return res.status(200).json({
            success: true,
            data: {
                salesByCategory,
                monthlySales
            }
        });

    } catch (error) {
        console.error("Get sales analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales analytics."
        });
    }
};

module.exports = {
  getInventoryItems: exports.getInventoryItems,
  updateInventoryItem: exports.updateInventoryItem,
  restockInventoryItems: exports.restockInventoryItems,
  updateSelectedInventoryItems: exports.updateSelectedInventoryItems,
  getSalesAnalytics
};

