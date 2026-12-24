const express = require("express");
const router = express.Router();

const {
  getReports,
  getReportNotifications
} = require("../controllers/reportsController");

router.get("/", getReports);

router.get("/notifications", getReportNotifications);

module.exports = router;