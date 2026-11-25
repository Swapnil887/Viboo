const express = require("express");
const {
  assignAttributesToCategory,
  getCategoryAttributeValue,
} = require("../controllers/categoryAttribute.controller");

const router = express.Router();

router.get("/", getCategoryAttributeValue);
router.post("/:categoryId/attributes", assignAttributesToCategory);

module.exports = router;
