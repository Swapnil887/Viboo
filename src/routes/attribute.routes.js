const express = require("express");

const {
  createAttribute,
  getAllAttributes,
  createAttributeValues,
  updateAttribute,
} = require("../controllers/attribute.controller");

const router = express.Router();
router.get("/", getAllAttributes);
router.post("/", createAttribute);
router.patch("/:attributeId", updateAttribute);
router.post("/:attributeId/values", createAttributeValues);

module.exports = router;
