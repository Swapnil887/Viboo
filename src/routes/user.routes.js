const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getMyProfile,
} = require("../controllers/user.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", authenticateUser, getMyProfile);

module.exports = router;
