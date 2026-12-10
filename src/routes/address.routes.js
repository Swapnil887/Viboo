const express = require("express");
const router = express.Router();

const {
  createAddress,
  getAddresses,
  deleteAddress,
  updateAddress
} = require("../controllers/address.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/", authenticateUser, createAddress);
router.get("/", authenticateUser, getAddresses);
router.patch("/:id", authenticateUser, updateAddress);
router.delete("/:id", authenticateUser, deleteAddress);

module.exports = router;
