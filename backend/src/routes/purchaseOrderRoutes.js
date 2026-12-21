const express = require("express");
const router = express.Router();

const {
  getPurchaseOrderOptions,
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
  cancelPurchaseOrder,
  receivePurchaseOrder,
} = require("../controllers/purchaseOrderController");

router.get("/options", getPurchaseOrderOptions);
router.get("/", getPurchaseOrders);
router.post("/", createPurchaseOrder);
router.put("/:orderNo", updatePurchaseOrder);
router.delete("/:orderNo", deletePurchaseOrder);
router.patch("/:orderNo/cancel", cancelPurchaseOrder);
router.patch("/:orderNo/receive", receivePurchaseOrder);

module.exports = router;