const prisma = require("../config/database");

// Add item to cart
const addToCart = async (req, res) => {
  try {
    const { variantId, quantity = 1 } = req.body;
    const userId = req.user.userId;
    console.log(variantId);
    // Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    // Check product variant
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: true,
        inventories: true,
      },
    });

    console.log(variant, "gerer");

    if (!variant || !variant.isActive || variant.product.status !== "ACTIVE") {
      return res.status(404).json({
        success: false,
        message: "Product variant is not available",
      });
    }

    // Calculate available stock across warehouses
    const availableStock = variant.inventories.reduce(
      (total, inventory) =>
        total + inventory.quantity - inventory.reservedQuantity,
      0,
    );

    console.log("availableStock",availableStock)

    // Get existing cart
    let cart = await prisma.cart.findUnique({
      where: { userId },
    });

    // Create cart if it doesn't exist
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
      });
    }

    // Check existing cart item
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId,
        },
      },
    });

    const finalQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    if (finalQuantity > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} units are available`,
      });
    }

    // Add or update cart item
    const cartItem = await prisma.cartItem.upsert({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId,
        },
      },
      update: {
        quantity: finalQuantity,
      },
      create: {
        cartId: cart.id,
        variantId,
        quantity,
      },
      include: {
        variant: {
          include: {
            product: true,
            options: {
              include: {
                optionValue: {
                  include: {
                    option: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      data: cartItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get user's cart
const getCart = async (req, res) => {
  try {
    const userId = req.user.userId;

    const cart = await prisma.cart.findUnique({
      where: {
        userId,
      },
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
                productPrices: true,
                inventories: true,
              },
            },
          },
        },
      },
    });

    if (!cart) {
      return res.status(200).json({
        success: true,
        message: "Cart is empty",
        data: {
          items: [],
          totalItems: 0,
        },
      });
    }

    const totalItems = cart.items.reduce(
      (total, item) => total + item.quantity,
      0,
    );

    res.status(200).json({
      success: true,
      data: {
        ...cart,
        totalItems,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;
    const userId = req.user.userId;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    // Find cart item belonging to the logged-in user
    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id,
        cart: {
          userId,
        },
      },
      include: {
        variant: {
          include: {
            product: true,
            inventories: true,
          },
        },
      },
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    const { variant } = cartItem;

    if (!variant.isActive || variant.product.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Product is not available",
      });
    }

    const availableStock = variant.inventories.reduce(
      (total, inventory) =>
        total + inventory.quantity - inventory.reservedQuantity,
      0,
    );

    if (quantity > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} units are available`,
      });
    }

    const updatedItem = await prisma.cartItem.update({
      where: { id },
      data: { quantity },
      include: {
        variant: {
          include: {
            product: true,
            options: {
              include: {
                optionValue: {
                  include: { option: true },
                },
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated successfully",
      data: updatedItem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id,
        cart: {
          userId,
        },
      },
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    await prisma.cartItem.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
};
