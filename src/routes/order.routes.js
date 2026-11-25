const express = require("express");
const router = express.Router();

const { createOrder } = require("../controllers/order.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/", authenticateUser, createOrder);

module.exports = router;
