
const multer = require("multer");
const path = require("path");

const allowedTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "video/mp4": [".mp4"],
  "video/webm": [".webm"],
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const extensions = allowedTypes[file.mimetype];

  if (!extensions) {
    return cb(new Error("Unsupported file type"));
  }

  const extension = path.extname(file.originalname).toLowerCase();

  if (!extensions.includes(extension)) {
    return cb(new Error("File extension does not match MIME type"));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1,
  },
});

module.exports = upload;
