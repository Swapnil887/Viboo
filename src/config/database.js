const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("../generated/prisma/client");
const fs = require("fs");
const path = require("path");

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,

    // ssl: {
    //     ca: fs.readFileSync(
    //         path.join(__dirname, "../certs/global-bundle.pem"),
    //         "utf8"
    //     ),
    //     rejectUnauthorized: true,
    // },
});

const prisma = new PrismaClient({
  adapter,
});



module.exports = prisma;
