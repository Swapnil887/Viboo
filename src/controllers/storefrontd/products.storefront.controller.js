const prisma = require("../../config/database");

const getAllChildCategoryIds = async (categoryIds) => {
  const allCategoryIds = new Set(categoryIds);
  let currentIds = categoryIds;

  while (currentIds.length > 0) {
    const children = await prisma.category.findMany({
      where: {
        parentId: {
          in: currentIds,
        },
      },
      select: {
        id: true,
      },
    });

    const childIds = children
      .map((category) => category.id)
      .filter((id) => !allCategoryIds.has(id));

    childIds.forEach((id) => allCategoryIds.add(id));

    currentIds = childIds;
  }

  return [...allCategoryIds];
};

const getFilteredProduct = async (req, res) => {
  try {
    const { filter, page = 1, limit = 12 } = req.query;

    // console.log("Received filter:", filter);

    let parsedFilter = {
      category: [],
      attribute: {},
      freshArrivals: false,
    };

    // Parse filter only if provided
    if (filter) {
      try {
        parsedFilter = JSON.parse(filter);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid filter JSON",
        });
      }
    }

    const { category = [], attribute = {} } = parsedFilter;

    // console.log("Parsed Filter:", parsedFilter);

    if (!Array.isArray(category)) {
      return res.status(400).json({
        success: false,
        message: "Category must be an array",
      });
    }

    if (
      !attribute ||
      typeof attribute !== "object" ||
      Array.isArray(attribute)
    ) {
      return res.status(400).json({
        success: false,
        message: "Attribute must be an object",
      });
    }

    for (const [name, values] of Object.entries(attribute)) {
      if (!Array.isArray(values)) {
        return res.status(400).json({
          success: false,
          message: `Values of ${name} must be an array`,
        });
      }
    }

    // 2. Pagination
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));

    const skip = (currentPage - 1) * pageSize;

    // 3. Build filters
    const AND = [];

    // Category filtering
    if (category.length > 0) {
      const categories = await prisma.category.findMany({
        where: {
          slug: {
            in: category,
          },
        },
        select: {
          id: true,
        },
      });

      if (categories.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      const categoryIds = await getAllChildCategoryIds(
        categories.map((item) => item.id),
      );

      AND.push({
        categories: {
          some: {
            categoryId: {
              in: categoryIds,
            },
          },
        },
      });
    }

    // Attribute filtering
    for (const [attributeName, values] of Object.entries(attribute)) {
      if (values.length === 0) continue;
      // console.log("Attribute Name:", attributeName, "Values:", values);
      AND.push({
        productAttributes: {
          some: {
            attribute: {
              name: {
                equals: attributeName,
                mode: "insensitive",
              },
            },
            attributeValue: {
              value: {
                in: values,
                mode: "insensitive",
              },
            },
          },
        },
      });
    }

    // Only active products for storefront
    const where = {
      status: "ACTIVE",
      AND,
    };

    // 4. Current price condition
    const now = new Date();

    const activePriceWhere = {
      status: "ACTIVE",
      startsAt: {
        lte: now,
      },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    };

    // 5. Fetch products and total count
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,

        skip,
        take: pageSize,

        orderBy: {
          createdAt: "desc",
        },

        select: {
          id: true,
          name: true,
          slug: true,
          isFeatured: true,

          brand: {
            select: {
              name: true,
              slug: true,
            },
          },

          // Product-level primary image
          productImages: {
            where: {
              variantId: null,
            },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: {
              imageUrl: true,
              altText: true,
            },
          },

          // Only required variant information
          productVariants: {
            where: {
              isActive: true,
            },

            select: {
              id: true,

              options: {
                select: {
                  optionValue: {
                    select: {
                      value: true,
                      option: {
                        select: {
                          name: true,
                        },
                      },
                    },
                  },
                },
              },

              productPrices: {
                where: activePriceWhere,
                orderBy: {
                  startsAt: "desc",
                },
                take: 1,
                select: {
                  price: true,
                  compareAtPrice: true,
                  currency: true,
                },
              },

              // Used only to calculate availability
              inventories: {
                select: {
                  quantity: true,
                  reservedQuantity: true,
                },
              },

              // Only one image per variant
              productImages: {
                orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                take: 1,
                select: {
                  imageUrl: true,
                  altText: true,
                },
              },
            },
          },
        },
      }),

      prisma.product.count({ where }),
    ]);

    // 6. Transform response for listing cards
    const formattedProducts = products.map((product) => {
      const variants = product.productVariants.map((variant) => {
        const currentPrice = variant.productPrices[0];

        const availableStock = variant.inventories.reduce(
          (total, inventory) =>
            total +
            Math.max(0, inventory.quantity - inventory.reservedQuantity),
          0,
        );

        return {
          id: variant.id,

          price: currentPrice ? Number(currentPrice.price) : null,

          compareAtPrice:
            currentPrice?.compareAtPrice != null
              ? Number(currentPrice.compareAtPrice)
              : null,

          currency: currentPrice?.currency ?? null,

          inStock: availableStock > 0,

          options: variant.options.map((item) => ({
            name: item.optionValue.option.name,
            value: item.optionValue.value,
          })),

          image: variant.productImages[0]?.imageUrl ?? null,
        };
      });

      // Calculate product price range
      const prices = variants
        .map((variant) => variant.price)
        .filter((price) => price !== null);

      const comparePrices = variants
        .map((variant) => variant.compareAtPrice)
        .filter((price) => price !== null);

      const primaryImage = product.productImages[0];

      // Fallback to first available variant image
      const image =
        primaryImage?.imageUrl ??
        variants.find((variant) => variant.image)?.image ??
        null;

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        isFeatured: product.isFeatured,

        brand: product.brand?.name ?? null,

        image,

        price: prices.length
          ? {
              min: Math.min(...prices),
              max: Math.max(...prices),
              currency: variants.find((v) => v.currency)?.currency ?? "INR",
            }
          : null,

        compareAtPrice: comparePrices.length
          ? {
              min: Math.min(...comparePrices),
              max: Math.max(...comparePrices),
            }
          : null,

        variants,
      };
    });

    // 7. Response
    return res.status(200).json({
      success: true,
      total,
      pagination: {
        currentPage,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: currentPage * pageSize < total,
        hasPreviousPage: currentPage > 1,
      },
      products: formattedProducts,
    });
  } catch (error) {
    // console.error("Get Filtered Product Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getFilteredProduct,
};
