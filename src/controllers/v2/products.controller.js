
const prisma = require("../../config/database");

const getProductVariantDetails = async (req, res) => {
  try {
    const { variantId } = req.params;

    // console.log("Received variantId:", variantId);

    const currentDate = new Date();

    const variant = await prisma.productVariant.findUnique({
      where: {
        id: variantId,
      },

      include: {
        // Selected variant options
        options: {
          include: {
            optionValue: {
              include: {
                option: true,
              },
            },
          },
        },

        // Selected variant prices
        productPrices: {
          where: {
            status: "ACTIVE",
            startsAt: {
              lte: currentDate,
            },
            OR: [
              { endsAt: null },
              { endsAt: { gte: currentDate } },
            ],
          },
          orderBy: {
            startsAt: "desc",
          },
        },

        // Selected variant images
        productImages: {
          orderBy: {
            sortOrder: "asc",
          },
        },

        // Selected variant inventory
        inventories: {
          include: {
            warehouse: true,
          },
        },

        // Related product
        product: {
          include: {
            brand: true,

            categories: {
              include: {
                category: {
                  include: {
                    parent: true,
                  },
                },
              },
            },

            productAttributes: {
              include: {
                attribute: true,
                attributeValue: true,
              },
            },

            // Only product-level images
            productImages: {
              where: {
                variantId: null,
              },
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
        },
      },
    });

    if (!variant) {
      return res.status(404).json({
        success: false,
        message: "Product variant not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product variant details fetched successfully",
      data: variant,
    });

  } catch (error) {
    console.error("Get Product Variant Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch product variant details",
      error: error.message,
    });
  }
};

module.exports = {
  getProductVariantDetails,
};
