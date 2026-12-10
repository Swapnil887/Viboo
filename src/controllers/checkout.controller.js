const prisma = require("../config/database");

const checkoutPreview = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { addressId } = req.body;

    const now = new Date();

    // 1. Verify shipping address belongs to user
    const address = await prisma.address.findFirst({
      where: {
        id: addressId,
        userId,
      },
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Shipping address not found",
      });
    }

    // 2. Get user's cart
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    brand: true,
                    productImages: true,
                  },
                },
                options: {
                  include: {
                    optionValue: {
                      include: {
                        option: true,
                      },
                    },
                  },
                },
                productPrices: {
                  where: {
                    status: "ACTIVE",
                    currency: "INR",
                    startsAt: { lte: now },
                    OR: [{ endsAt: null }, { endsAt: { gt: now } }],
                  },
                  orderBy: {
                    startsAt: "desc",
                  },
                  take: 1,
                },
                inventories: true,
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    // 3. Validate items and calculate subtotal
    let subtotal = 0;
    const items = [];

    for (const item of cart.items) {
      const variant = item.variant;

      if (!variant.isActive || variant.product.status !== "ACTIVE") {
        return res.status(400).json({
          success: false,
          message: `${variant.product.name} is not available`,
        });
      }

      const availableStock = variant.inventories.reduce(
        (total, inventory) =>
          total + inventory.quantity - inventory.reservedQuantity,
        0,
      );

      if (item.quantity > availableStock) {
        return res.status(400).json({
          success: false,
          message: `Only ${availableStock} units available for ${variant.product.name}`,
        });
      }

      const currentPrice = variant.productPrices[0];

      if (!currentPrice) {
        return res.status(400).json({
          success: false,
          message: `Price not available for ${variant.product.name}`,
        });
      }

      const unitPrice = Number(currentPrice.price);
      const lineTotal = unitPrice * item.quantity;

      subtotal += lineTotal;

      items.push({
        cartItemId: item.id,
        variantId: variant.id,
        product: variant.product,
        options: variant.options,
        quantity: item.quantity,
        unitPrice,
        compareAtPrice: currentPrice.compareAtPrice
          ? Number(currentPrice.compareAtPrice)
          : null,
        currency: currentPrice.currency,
        availableStock,
        lineTotal: Number(lineTotal.toFixed(2)),
      });
    }

    subtotal = Number(subtotal.toFixed(2));

    // 4. Return checkout summary
    return res.status(200).json({
      success: true,
      message: "Checkout preview generated successfully",
      data: {
        address,
        items,
        summary: {
          totalItems: items.reduce((total, item) => total + item.quantity, 0),
          subtotal,
          discount: 0,
          shippingCharge: 0,
          tax: 0,
          totalAmount: subtotal,
          currency: "INR",
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = { checkoutPreview };
