const express = require("express");
const router = express.Router();

const { checkoutPreview } = require("../controllers/checkout.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/preview", authenticateUser, checkoutPreview);

module.exports = router;
