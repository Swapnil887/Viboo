const razorpay = require("../../config/razorpay");
const prisma = require("../../config/database");
const crypto = require("crypto");

const createRazorpayOrder = async (req, res) => {
  try {
    const { orderId } = req.body;

    // console.log("orderId", orderId);

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    // 1. Find Viboo order
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },
    });

    // console.log("order", order);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }
    // console.log(order?.userId, req?.user?.userId);
    // 2. Check order ownership
    if (order?.userId !== req?.user?.userId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access to this order",
      });
    }

    // console.log("22");

    // 3. Validate payment method
    if (order.paymentMethod !== "ONLINE") {
      return res.status(400).json({
        success: false,
        message: "This order is not an online payment order",
      });
    }
    // console.log("33");
    // 4. Check payment status
    if (order.paymentStatus !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: "Order is not eligible for payment",
      });
    }

    // 5. Convert INR to paise
    const amount = Math.round(Number(order.totalAmount) * 100);

    // 6. Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount,
      currency: order.currency,
      receipt: order.orderNumber,
    });

    // 7. Save Razorpay order ID
    await prisma.order.update({
      where: {
        id: order.id,
      },
      data: {
        razorpayOrderId: razorpayOrder.id,
      },
    });

    // 8. Send response
    return res.status(200).json({
      success: true,
      message: "Payment order created successfully",
      data: {
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        razorpayKey: process.env.RAZORPAY_KEY_ID,
        vibooOrderId: order.id,
      },
    });
  } catch (error) {
    console.error("Create payment order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create payment order",
    });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const {
      orderId,
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
    } = req.body;

    // 1. Validate request
    if (
      !orderId ||
      !razorpay_payment_id ||
      !razorpay_order_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "All payment details are required",
      });
    }

    // 2. Get authenticated user
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // 3. Find order
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // 4. Verify Razorpay order ID
    if (order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Invalid Razorpay order ID",
      });
    }

    // 5. Handle duplicate verification
    if (order.paymentStatus === "PAID") {
      if (order.razorpayPaymentId === razorpay_payment_id) {
        return res.status(200).json({
          success: true,
          message: "Payment already verified",
        });
      }

      return res.status(409).json({
        success: false,
        message: "Order has already been paid",
      });
    }

    // 6. Generate signature
    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new Error("Razorpay secret is not configured");
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    // 7. Compare signatures
    const generatedBuffer = Buffer.from(generatedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    const isValid =
      generatedBuffer.length === receivedBuffer.length &&
      crypto.timingSafeEqual(generatedBuffer, receivedBuffer);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed",
      });
    }

    // 8. Update order
    // 1. Update order payment status
    await prisma.order.update({
      where: {
        id: orderId,
      },
      data: {
        paymentStatus: "PAID",
        razorpayPaymentId: razorpay_payment_id,
        status: "CONFIRMED",
      },
    });

    let cart = await prisma.cart.findFirst({
      where: {
        userId: userId,
      },
    });

    // 2. Clear cart
    await prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
      },
    });

    // 9. Success response
    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment",
    });
  }
};

module.exports = {
  createRazorpayOrder,
  verifyPayment,
};
