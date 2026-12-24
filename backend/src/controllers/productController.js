
const db = require("../config/database");

// Stock status
const getStatus = (quantity) => {
  const stock = Number(quantity);

  if (stock === 0) return "Out of Stock";
  if (stock <= 40) return "Low Stock";

  return "In Stock";
};

// Format product data
const formatProduct = (item) => ({
  id: item.item_id,
  item_id: item.item_id,
  product_code: item.product_code,
  name: item.item_name,
  category: item.category || "Other Items",
  unit: item.unit || "Pack",
  price: Number(item.unit_price),
  stock: Number(item.quantity),
  item_discount: Number(item.item_discount ?? 0),
  status: getStatus(item.quantity),
  image: item.image_path || null,
  image_path: item.image_path || null,
});


// Generate the next available product code
// Only active products are considered.
// Archived product codes can be reused.

const generateProductCode = async () => {
  const [rows] = await db.execute(
    `SELECT product_code
     FROM item
     WHERE is_archived = 0`
  );

  const usedNumbers = new Set(
    rows
      .map((row) => {
        const match = String(row.product_code || "").match(/^PRD(\d+)$/);
        return match ? Number(match[1]) : null;
      })
      .filter((number) => number !== null)
  );

  let nextNumber = 1;

  while (usedNumbers.has(nextNumber)) {
    nextNumber++;
  }

  return `PRD${String(nextNumber).padStart(5, "0")}`;
};


// GET all active products
exports.getAllItems = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT *
       FROM item
       WHERE is_archived = 0
       ORDER BY item_id ASC`
    );

    res.json(rows.map(formatProduct));
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({
      message: "Failed to load products",
    });
  }
};

// GET one active product
exports.getItemById = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT *
       FROM item
       WHERE item_id = ?
       AND is_archived = 0`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.json(formatProduct(rows[0]));
  } catch (error) {
    console.error("Get product error:", error);
    res.status(500).json({
      message: "Failed to load product",
    });
  }
};

// ADD product
exports.createItem = async (req, res) => {
  try {
    const {
  name,
  category,
  unit,
  price,
  stock,
  item_discount,
  image,
} = req.body;

    if (
      !name ||
      !category ||
      !unit ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required product details",
      });
    }

    const productName = String(name).trim();
    const productPrice = Number(price);
    const productStock = Number(stock);

    if (
      !productName ||
      !Number.isFinite(productPrice) ||
      productPrice < 0 ||
      !Number.isInteger(productStock) ||
      productStock < 0
    ) {
      return res.status(400).json({
        message: "Invalid product name, price or stock",
      });
    }

    const productDiscount = Number(item_discount ?? 0);

if (
  !Number.isFinite(productDiscount) ||
  productDiscount < 0 ||
  productDiscount > 100
) {
  return res.status(400).json({
    message: "Discount must be between 0% and 100%",
  });
}

    const productCode = await generateProductCode();

const [result] = await db.execute(
  `INSERT INTO item
   (product_code, item_name, category, unit, unit_price, quantity, item_discount, image_path)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    productCode,
    productName,
    category,
    unit,
    productPrice,
    productStock,
    productDiscount,
    image || null,
  ]
);

    const [rows] = await db.execute(
      "SELECT * FROM item WHERE item_id = ?",
      [result.insertId]
    );

    res.status(201).json({
      message: "Product added successfully",
      product: formatProduct(rows[0]),
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({
      message: "Failed to add product",
    });
  }
};

// UPDATE product
exports.updateItem = async (req, res) => {
  try {
    const {
  name,
  category,
  unit,
  price,
  stock,
  item_discount,
  image,
} = req.body;

    if (
      !name ||
      !category ||
      !unit ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required product details",
      });
    }

    const productName = String(name).trim();
    const productPrice = Number(price);
    const productStock = Number(stock);

    if (
      !productName ||
      !Number.isFinite(productPrice) ||
      productPrice < 0 ||
      !Number.isInteger(productStock) ||
      productStock < 0
    ) {
      return res.status(400).json({
        message: "Invalid product name, price or stock",
      });
    }


    const productDiscount = Number(item_discount ?? 0);

if (
  !Number.isFinite(productDiscount) ||
  productDiscount < 0 ||
  productDiscount > 100
) {
  return res.status(400).json({
    message: "Discount must be between 0% and 100%",
  });
}
    const [result] = await db.execute(
  `UPDATE item
   SET item_name = ?,
       category = ?,
       unit = ?,
       unit_price = ?,
       quantity = ?,
       item_discount = ?,
       image_path = ?
   WHERE item_id = ?
   AND is_archived = 0`,
  [
    productName,
    category,
    unit,
    productPrice,
    productStock,
    productDiscount,
    image || null,
    req.params.id,
  ]
);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    const [rows] = await db.execute(
      "SELECT * FROM item WHERE item_id = ?",
      [req.params.id]
    );

    res.json({
      message: "Product updated successfully",
      product: formatProduct(rows[0]),
    });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({
      message: "Failed to update product",
    });
  }
};


// SMART DELETE product
exports.deleteItem = async (req, res) => {
  try {
    const itemId = req.params.id;

    // Check whether the product is used in sales records
    const [salesRows] = await db.execute(
      `SELECT 1
       FROM order_detail
       WHERE item_id = ?
       LIMIT 1`,
      [itemId]
    );

    // Check whether the product is used in purchase records
    const [purchaseRows] = await db.execute(
      `SELECT 1
       FROM purchase_order_details
       WHERE item_id = ?
       LIMIT 1`,
      [itemId]
    );

    const isUsedInSales = salesRows.length > 0;
    const isUsedInPurchases = purchaseRows.length > 0;

    // If used in sales or purchases, archive the product
    if (isUsedInSales || isUsedInPurchases) {
      const [result] = await db.execute(
        `UPDATE item
         SET is_archived = 1
         WHERE item_id = ?
         AND is_archived = 0`,
        [itemId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Product not found or already archived",
        });
      }

      return res.json({
        action: "archived",
        message:
          "This product is used in transaction records. It has been archived successfully.",
      });
    }

    // If not used in any records, permanently delete it
    const [result] = await db.execute(
      `DELETE FROM item
       WHERE item_id = ?
       AND is_archived = 0`,
      [itemId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Product not found or already archived",
      });
    }

    return res.json({
      action: "deleted",
      message: "Product deleted permanently.",
    });

  } catch (error) {
    console.error("Smart delete product error:", error);

    // Safety fallback: if a transaction references the product,
    // archive it instead of deleting it.
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      try {
        const [result] = await db.execute(
          `UPDATE item
           SET is_archived = 1
           WHERE item_id = ?
           AND is_archived = 0`,
          [req.params.id]
        );

        if (result.affectedRows > 0) {
          return res.json({
            action: "archived",
            message:
              "This product is used in transaction records. It has been archived successfully.",
          });
        }
      } catch (archiveError) {
        console.error("Fallback archive error:", archiveError);
      }
    }

    return res.status(500).json({
      message: "Failed to delete or archive product",
    });
  }
};

// GET categories
exports.getCategories = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT category_id, category_name
       FROM item_categories
       ORDER BY category_name`
    );

    res.json(rows);
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({
      message: "Failed to load categories",
    });
  }
};

// ADD category
exports.createCategory = async (req, res) => {
  try {
    const categoryName = String(
      req.body.category_name || ""
    ).trim();

    if (!categoryName) {
      return res.status(400).json({
        message: "Category name is required",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO item_categories (category_name)
       VALUES (?)`,
      [categoryName]
    );

    res.status(201).json({
      message: "Category added successfully",
      category: {
        category_id: result.insertId,
        category_name: categoryName,
      },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    console.error("Create category error:", error);
    res.status(500).json({
      message: "Failed to add category",
    });
  }
};


// GET today's sales revenue
exports.getTodaySalesRevenue = async (req, res) => {
  try {
    // Get today's date according to Sri Lankan time
    const dateParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Colombo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const dateValues = {};

    dateParts.forEach((part) => {
      if (part.type !== "literal") {
        dateValues[part.type] = part.value;
      }
    });

    const today = `${dateValues.year}-${dateValues.month}-${dateValues.day}`;

    // Calculate today's total sales revenue
    const [rows] = await db.execute(
      `SELECT
         COALESCE(SUM(amount), 0) AS total_revenue
       FROM orders
       WHERE date = ?`,
      [today]
    );

    return res.status(200).json({
      success: true,
      date: today,
      total_revenue: Number(rows[0].total_revenue),
    });

  } catch (error) {
    console.error("Get today's sales revenue error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve today's sales revenue.",
    });
  }
};
