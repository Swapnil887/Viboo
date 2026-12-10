const express = require("express");
const {
  createWarehouse,
  getWarehouse,
} = require("../controllers/warehouse.controller");

const router = express.Router();

router.get("/", getWarehouse);
router.post("/", createWarehouse);

module.exports = router;
