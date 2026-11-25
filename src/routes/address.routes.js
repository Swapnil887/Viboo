const express = require("express");
const router = express.Router();

const {
  createAddress,
  getAddresses,
} = require("../controllers/address.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/", authenticateUser, createAddress);
router.get("/", authenticateUser, getAddresses);

module.exports = router;
