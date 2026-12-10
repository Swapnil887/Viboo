
const express = require("express");
const router = express.Router();

const {
  createRazorpayOrder,verifyPayment
} = require("../../controllers/storefrontd/payment.storefront.controller");
const authenticateUser = require("../../Middlewares/auth.middleware");

router.post("/create-order",authenticateUser, createRazorpayOrder);
router.post("/verify",authenticateUser, verifyPayment);

module.exports = router;
