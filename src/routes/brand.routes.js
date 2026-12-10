const express = require("express");
const { createBrand, getBrands } = require("../controllers/brand.controller");

const router = express.Router();

router.get("/", getBrands);
router.post("/", createBrand);

module.exports = router;
