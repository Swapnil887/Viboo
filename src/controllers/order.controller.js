const prisma = require("../config/database");
const crypto = require("crypto");

const getOrderById = async (req, res) => {
  try {
    const orderId = req.params.id;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        items: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: {
        order,
      },
    });
  } catch (error) {
    console.error("Get order error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching order",
    });
  }
};

const createOrder = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { addressId, paymentMethod } = req.body;

    if (!addressId) {
      return res.status(400).json({
        success: false,
        message: "Address ID is required",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Verify address ownership
      const address = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
      });

      if (!address) {
        throw new Error("Shipping address not found");
      }

      // 2. Fetch cart with products, prices and inventory
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                  productPrices: {
                    where: {
                      status: "ACTIVE",
                      currency: "INR",
                      startsAt: { lte: new Date() },
                      OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
                    },
                    orderBy: { startsAt: "desc" },
                    take: 1,
                  },
                  inventories: true,
                  productImages: {
                    where: { isPrimary: true },
                    take: 1,
                  },
                },
              },
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new Error("Your cart is empty");
      }

      // 3. Validate items and calculate amount
      let subtotal = 0;
      const orderItems = [];

      for (const item of cart.items) {
        const variant = item.variant;

        if (!variant.isActive || variant.product.status !== "ACTIVE") {
          throw new Error(`${variant.product.name} is not available`);
        }

        const availableStock = variant.inventories.reduce(
          (total, inventory) =>
            total + inventory.quantity - inventory.reservedQuantity,
          0,
        );

        if (item.quantity > availableStock) {
          throw new Error(`Insufficient stock for ${variant.product.name}`);
        }

        const price = variant.productPrices[0];

        if (!price) {
          throw new Error(`Price not available for ${variant.product.name}`);
        }

        const unitPrice = Number(price.price);
        const totalPrice = Number((unitPrice * item.quantity).toFixed(2));

        subtotal += totalPrice;

        orderItems.push({
          variantId: variant.id,
          productName: variant.product.name,
          variantSku: variant.sku,
          productImage: variant.productImages[0]?.imageUrl || null,
          quantity: item.quantity,
          unitPrice,
          totalPrice,
        });
      }

      subtotal = Number(subtotal.toFixed(2));

      // 4. Create order
      const order = await tx.order.create({
        data: {
          orderNumber: `VIB-${crypto
            .randomUUID()
            .replace(/-/g, "")
            .slice(0, 12)
            .toUpperCase()}`,

          userId,
          subtotal,
          totalAmount: subtotal,
          currency: "INR",

          shippingFirstName: address.firstName,
          shippingLastName: address.lastName,
          shippingPhone: address.phone,
          shippingAddress1: address.addressLine1,
          shippingAddress2: address.addressLine2,
          shippingLandmark: address.landmark,
          shippingCity: address.city,
          shippingState: address.state,
          shippingPostalCode: address.postalCode,
          shippingCountry: address.country,
          paymentMethod: paymentMethod || "ONLINE",

          items: {
            create: orderItems,
          },
        },
        include: {
          items: true,
        },
      });

      return order;
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const updateOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { paymentStatus, razorpayPaymentId } = req.body;
    // console.log("paymentStatus", paymentStatus);
    // console.log("razorpayPaymentId", razorpayPaymentId);
    const order = await prisma.order.update({
      where: {
        id: orderId,
      },
      data: {
        paymentStatus,
        razorpayPaymentId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      data: order,
    });
  } catch (error) {
    console.error("Update order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order",
    });
  }
};

const getMyOrders = async (req, res) => {
  try {
    // console.log("req.user-inside");
    const userId = req.user?.userId;
    // console.log("userId", userId);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login.",
      });
    }

    const orders = await prisma.order.findMany({
      where: {
        userId,
      },
      include: {
        items: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: orders,
    });
  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

module.exports = { createOrder, updateOrder, getOrderById, getMyOrders };
