const express = require("express");
const router = express.Router();

const {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
} = require("../controllers/cart.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/items", authenticateUser, addToCart);
router.get("/", authenticateUser, getCart);
router.patch("/items/:id", authenticateUser, updateCartItem);
router.delete("/items/:id", authenticateUser, removeCartItem);

module.exports = router;
