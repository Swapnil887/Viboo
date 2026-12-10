const express = require("express");
const { getProductVariantDetails } = require("../../controllers/v2/products.controller");
const router = express.Router();

router.get("/variant/:variantId", getProductVariantDetails);

module.exports = router;
