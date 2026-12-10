const prisma = require("../../config/database");

const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const validOrderStatuses = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    const validPaymentStatuses = [
      "PENDING",
      "PAID",
      "FAILED",
      "REFUNDED",
    ];

    const { status, paymentStatus } = req.query;

    const where = {};

    if (status && validOrderStatuses.includes(status)) {
      where.status = status;
    }

    if (paymentStatus && validPaymentStatuses.includes(paymentStatus)) {
      where.paymentStatus = paymentStatus;
    }

    const [orders, totalOrders] = await Promise.all([
      prisma.order.findMany({
        where,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          paymentMethod: true,
          totalAmount: true,
          currency: true,

          shippingFirstName: true,
          shippingLastName: true,
          shippingPhone: true,

          createdAt: true,

          items: {
            select: {
              id: true,
              productName: true,
              productImage: true,
              quantity: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),

      prisma.order.count({ where }),
    ]);

    const totalPages = Math.ceil(totalOrders / limit);

    return res.status(200).json({
      success: true,
      message: "All orders fetched successfully",
      data: orders,
      pagination: {
        totalOrders,
        currentPage: page,
        totalPages,
        limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Get all orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch all orders",
    });
  }
};

module.exports = {getAllOrders}