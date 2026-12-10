
const express = require("express");
const router = express.Router();

const upload = require("../Middlewares/upload.middleware");

const {
  uploadMedia,
} = require("../controllers/media.controller");

router.post("/upload", upload.single("file"), uploadMedia);

module.exports = router;
