
require("dotenv").config();

const {
  S3Client,
  HeadBucketCommand,
} = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

async function testConnection() {
  try {
    // console.log("process.env.AWS_REGION,",process.env.AWS_REGION,)
    await s3.send(
      new HeadBucketCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
      })
    );

    // console.log("S3 connection successful!");
  } catch (error) {
    console.error("S3 connection failed:", error);
  }
}

testConnection();
