const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const app = express();
const productRoutes = require("./routes/product.routes");
const productRoutesV2 = require("./routes/v2/products.routes");
const brandRoutes = require("./routes/brand.routes");
const categoryRoutes = require("./routes/category.routes");
const attributeRoutes = require("./routes/attribute.routes");
const categoryAttributeRoutes = require("./routes/categoryAttribute.routes");
const warehouseRoutes = require("./routes/warehouse.routes");
const addressRoutes = require("./routes/address.routes");
const cartRoutes = require("./routes/cart.routes");
const orderRoutes = require("./routes/order.routes");
const mediaRoutes = require("./routes/media.routes");

// storefront routes
const storefrontCategoryRoutes = require("./routes/storefront/category.storefront.route");
const storefrontProductRoutes = require("./routes/storefront/product.storefront.route");
const storefrontPaymentRoutes = require("./routes/storefront/payment.storefront.routes");

const userRoutes = require("./routes/user.routes");
const checkoutRoutes = require("./routes/checkout.routes");

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "https://admin.viboo.com",
  "https://www.viboo.com",
  "https://viboo-fe-eta.vercel.app"
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests without an origin (Postman, server-to-server, etc.)
      if (!origin || allowedOrigins.includes(origin)) {
        
        return callback(null, true);
      }
// console.log("origin",origin)
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(cookieParser());
app.use(express.json());


app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "E-commerce API is running",
  });
});

app.use("/api/brand", brandRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/attributes", attributeRoutes);
app.use("/api/categories", categoryAttributeRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/products", productRoutes);
app.use("/api/v", productRoutesV2);
app.use("/api/users", userRoutes);

app.use("/api/checkout", checkoutRoutes);




// Storefront routes
app.use("/api/storefront/categories", storefrontCategoryRoutes);
app.use("/api/storefront/products", storefrontProductRoutes);
app.use("/api/storefront/cart", cartRoutes);
app.use("/api/storefront/addresses", addressRoutes);
app.use("/api/storefront/orders", orderRoutes);
app.use("/api/storefront/payments", storefrontPaymentRoutes);

// media

app.use("/api/media", mediaRoutes);

module.exports = app;
