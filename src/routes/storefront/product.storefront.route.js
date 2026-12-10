
const express = require("express");
const { getFilteredProduct } = require("../../controllers/storefrontd/products.storefront.controller");
const router = express.Router();


router.get("/",getFilteredProduct)



module.exports = router;