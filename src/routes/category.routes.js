const express = require("express");

const {
  createCategory,
  getCategory,
  updateCategory,
  getAllFilter,
} = require("../controllers/category.controller");

const router = express.Router();

router.get("/", getCategory);

router.get("/filter", getAllFilter);

router.patch("/:categoryId", updateCategory);

router.post("/", createCategory);

module.exports = router;
