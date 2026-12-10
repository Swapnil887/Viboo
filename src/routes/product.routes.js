const express = require("express");
const {
  getProductById,
  createProduct,
  addProductAttributes,
  createProductOptions,
  createOptionValues,
  createProductVariants,
  createVariantPrice,
  addProductImages,
  addVariantInventory,
  getProducts,
  productVarients,
  getOptionValues,
  getFilteredProduct,
  updateProduct
} = require("../controllers/product.controller");

const router = express.Router();

router.get("/filter", getFilteredProduct);

router.get("/", getProducts);

// updateProduct

router.patch("/:productId", updateProduct);

router.get("/variant", productVarients);

router.get("/options/:productId", getOptionValues);

router.get("/:productId", getProductById);

router.post("/", createProduct);

router.post("/:productId", createProductVariants);

router.post("/:productId/attributes", addProductAttributes);

router.post("/:productId/options", createProductOptions);

router.post("/options/:optionId/values", createOptionValues);

router.post("/variants/:variantId/prices", createVariantPrice);

router.post("/:productId/images", addProductImages);

router.post("/variants/:variantId/inventory", addVariantInventory);

module.exports = router;
