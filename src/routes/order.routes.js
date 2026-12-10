const express = require("express");
const router = express.Router();

const { createOrder,updateOrder,getOrderById,getMyOrders
 } = require("../controllers/order.controller");
const authenticateUser = require("../Middlewares/auth.middleware");
const { getAllOrders } = require("../controllers/admin/order.controller");


router.get("/admin", getAllOrders)

router.get("/my-orders", authenticateUser, getMyOrders)
router.get("/:id", authenticateUser, getOrderById);
router.post("/", authenticateUser, createOrder);
router.patch("/:id", authenticateUser, updateOrder);;

module.exports = router;
