const { PutObjectCommand } = require("@aws-sdk/client-s3");
const path = require("path");

const s3 = require("../config/s3");

const uploadMedia = async (req, res) => {
  try {
    // 1. Validate file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a file",
      });
    }

    // 2. Get folder path from frontend
    const { folderPath } = req.body;

    if (!folderPath || typeof folderPath !== "string") {
      return res.status(400).json({
        success: false,
        message: "Folder path is required",
      });
    }

    const file = req.file;

    // 3. Normalize folder path
    const normalizedPath = folderPath
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "");

    const pathSegments = normalizedPath.split("/");
// console.log(pathSegments)
    // 4. Validate path structure
    const isValidPath =
      (pathSegments.length === 4 &&
        pathSegments[0] === "viboo" &&
        ["images", "videos"].includes(pathSegments[1]) &&
        pathSegments[2] === "category") ||
      (pathSegments.length === 5 &&
        pathSegments[0] === "viboo" &&
        ["images", "videos"].includes(pathSegments[1]) &&
        pathSegments[2] === "product");

    if (
      !isValidPath ||
      pathSegments.some(
        (segment) =>
          !segment ||
          segment === "." ||
          segment === ".." ||
          !/^[a-zA-Z0-9_-]+$/.test(segment),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid folder path",
      });
    }
    // 5. Get filename from frontend
    const originalName = path.basename(file.originalname);

    // Remove potentially unsafe characters
    const safeFileName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");

    if (!safeFileName) {
      return res.status(400).json({
        success: false,
        message: "Invalid file name",
      });
    }

    // 6. Generate final S3 key
    const key = `${normalizedPath}/${safeFileName}`;

    // 7. Upload to S3
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await s3.send(command);

    // 8. Generate URL
    const fileUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    return res.status(201).json({
      success: true,
      message: "Media uploaded successfully",
      data: {
        key,
        fileUrl,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      },
    });
  } catch (error) {
    console.error("Media upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Media upload failed",
    });
  }
};

module.exports = { uploadMedia };
