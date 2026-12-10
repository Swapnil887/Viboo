const { getCategoryProducts, getCategoryFilters } =  require("../../controllers/storefrontd/catgegory.storefront.controller");

const express = require("express");
const router = express.Router();


router.get("/",getCategoryProducts)
router.get("/:slug/filters",getCategoryFilters)


module.exports = router;