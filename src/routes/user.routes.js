const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getMyProfile,
  logoutUser
} = require("../controllers/user.controller");
const authenticateUser = require("../Middlewares/auth.middleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", authenticateUser, getMyProfile);
router.post("/logout", logoutUser);

module.exports = router;
