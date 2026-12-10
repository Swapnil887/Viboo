const prisma = require("../config/database");

const createProduct = async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      productType = "PHYSICAL",
      status = "DRAFT",
      brandId,
      isFeatured = false,
      categoryIds = [],
      attributes = [],
      options = [],
    } = req.body;

    // 1. Basic validation
    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Product name and slug are required",
      });
    }

    if (
      !Array.isArray(categoryIds) ||
      !Array.isArray(attributes) ||
      !Array.isArray(options)
    ) {
      return res.status(400).json({
        success: false,
        message: "Categories, attributes and options must be arrays",
      });
    }

    // 2. Validate attributes
    for (const item of attributes) {
      if (!item.attributeId) {
        return res.status(400).json({
          success: false,
          message: "Every attribute must have an attributeId",
        });
      }

      const valueCount = [
        item.attributeValueId,
        item.valueText,
        item.valueNumber,
        item.valueBoolean,
      ].filter((value) => value !== undefined && value !== null).length;

      if (valueCount !== 1) {
        return res.status(400).json({
          success: false,
          message: "Each attribute must have exactly one value",
        });
      }
    }

    // 3. Validate product options
    for (const option of options) {
      if (!option.name || !option.slug) {
        return res.status(400).json({
          success: false,
          message: "Every option must have a name and slug",
        });
      }

      if (!Array.isArray(option.values) || option.values.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Option ${option.name} must have at least one value`,
        });
      }

      for (const item of option.values) {
        if (!item.value || !item.slug) {
          return res.status(400).json({
            success: false,
            message: `Every value in ${option.name} must have a value and slug`,
          });
        }
      }
    }

    // 4. Create product with nested relations
    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,

        productType,
        status,
        isFeatured,

        // Brand
        ...(brandId && {
          brand: {
            connect: {
              id: brandId,
            },
          },
        }),

        // Categories
        categories: {
          create: categoryIds.map((categoryId, index) => ({
            category: {
              connect: {
                id: categoryId,
              },
            },
            isPrimary: index === 0,
          })),
        },

        // Product Attributes
        productAttributes: {
          create: attributes.map((item) => ({
            attribute: {
              connect: {
                id: item.attributeId,
              },
            },

            ...(item.attributeValueId && {
              attributeValue: {
                connect: {
                  id: item.attributeValueId,
                },
              },
            }),

            valueText: item.valueText ?? null,
            valueNumber: item.valueNumber ?? null,
            valueBoolean: item.valueBoolean ?? null,
          })),
        },

        // Product Options and Option Values
        productOptions: {
          create: options.map((option) => ({
            name: option.name,
            slug: option.slug,

            values: {
              create: option.values.map((item, index) => ({
                value: item.value,
                slug: item.slug,
                sortOrder: item.sortOrder ?? index,
              })),
            },
          })),
        },
      },

      // Return created relations
      include: {
        brand: true,

        categories: {
          include: {
            category: true,
          },
        },

        productAttributes: {
          include: {
            attribute: true,
            attributeValue: true,
          },
        },

        productOptions: {
          include: {
            values: {
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
        },
      },
    });

    // 5. Success response
    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    console.error("Create Product Error:", error);

    // Duplicate unique field
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message:
          "A product or related record with this unique value already exists",
        fields: error.meta?.target,
      });
    }

    // Foreign key constraint
    if (error.code === "P2003") {
      return res.status(400).json({
        success: false,
        message: "Invalid brand, category, attribute or attribute value ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const {
      name,
      slug,
      description,
      productType,
      status,
      brandId,
      isFeatured,
      categoryIds,
      attributes,
      options,
    } = req.body;

    // 1. Validate product ID
    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    // 2. Check whether product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        categories: true,
        productAttributes: true,
        productOptions: {
          include: {
            values: true,
          },
        },
      },
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // 3. Validate basic fields
    if (name !== undefined && !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product name cannot be empty",
      });
    }

    if (slug !== undefined && !slug.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product slug cannot be empty",
      });
    }

    // 4. Validate arrays
    if (
      (categoryIds !== undefined && !Array.isArray(categoryIds)) ||
      (attributes !== undefined && !Array.isArray(attributes)) ||
      (options !== undefined && !Array.isArray(options))
    ) {
      return res.status(400).json({
        success: false,
        message: "Categories, attributes and options must be arrays",
      });
    }

    // 5. Validate attributes
    if (attributes !== undefined) {
      for (const item of attributes) {
        if (!item.attributeId) {
          return res.status(400).json({
            success: false,
            message: "Every attribute must have an attributeId",
          });
        }

        const valueCount = [
          item.attributeValueId,
          item.valueText,
          item.valueNumber,
          item.valueBoolean,
        ].filter((value) => value !== undefined && value !== null).length;

        if (valueCount !== 1) {
          return res.status(400).json({
            success: false,
            message: "Each attribute must have exactly one value",
          });
        }
      }
    }

    // 6. Validate options
    if (options !== undefined) {
      for (const option of options) {
        if (!option.name || !option.slug) {
          return res.status(400).json({
            success: false,
            message: "Every option must have a name and slug",
          });
        }

        if (!Array.isArray(option.values) || option.values.length === 0) {
          return res.status(400).json({
            success: false,
            message: `Option ${option.name} must have at least one value`,
          });
        }

        for (const item of option.values) {
          if (!item.value || !item.slug) {
            return res.status(400).json({
              success: false,
              message: `Every value in ${option.name} must have a value and slug`,
            });
          }
        }
      }
    }

    // 7. Prepare product update data
    const updateData = {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(productType !== undefined && { productType }),
      ...(status !== undefined && { status }),
      ...(isFeatured !== undefined && { isFeatured }),

      ...(brandId !== undefined && {
        brand: brandId ? { connect: { id: brandId } } : { disconnect: true },
      }),

      // Update categories only if provided
      ...(categoryIds !== undefined && {
        categories: {
          deleteMany: {},
          create: categoryIds.map((categoryId, index) => ({
            category: {
              connect: { id: categoryId },
            },
            isPrimary: index === 0,
          })),
        },
      }),

      // Update attributes only if provided
      ...(attributes !== undefined && {
        productAttributes: {
          deleteMany: {},
          create: attributes.map((item) => ({
            attribute: {
              connect: { id: item.attributeId },
            },

            ...(item.attributeValueId && {
              attributeValue: {
                connect: { id: item.attributeValueId },
              },
            }),

            valueText: item.valueText ?? null,
            valueNumber: item.valueNumber ?? null,
            valueBoolean: item.valueBoolean ?? null,
          })),
        },
      }),

      // Update options only if provided
      ...(options !== undefined && {
        productOptions: {
          deleteMany: {},
          create: options.map((option) => ({
            name: option.name,
            slug: option.slug,

            values: {
              create: option.values.map((item, index) => ({
                value: item.value,
                slug: item.slug,
                sortOrder: item.sortOrder ?? index,
              })),
            },
          })),
        },
      }),
    };

    // 8. Update product

    const updatedProduct = await prisma.$transaction(async (tx) => {
      // A. Resolve attributes and attribute values
      const resolvedAttributes = [];

      if (attributes !== undefined) {
        for (const item of attributes) {
          // Find or create Attribute
          const attribute = await tx.attribute.upsert({
            where: {
              slug: item.attributeSlug,
            },
            update: {},
            create: {
              name: item.attributeName,
              slug: item.attributeSlug,
              dataType: item.attributeDataType,
            },
          });

          let attributeValueId = item.attributeValueId ?? null;

          // Find or create AttributeValue
          if (item.attributeValue) {
            const attributeValue = await tx.attributeValue.upsert({
              where: {
                attributeId_slug: {
                  attributeId: attribute.id,
                  slug: item.attributeValue.slug,
                },
              },
              update: {
                value: item.attributeValue.value,
              },
              create: {
                attributeId: attribute.id,
                value: item.attributeValue.value,
                slug: item.attributeValue.slug,
              },
            });

            attributeValueId = attributeValue.id;
          }

          resolvedAttributes.push({
            attributeId: attribute.id,
            attributeValueId,
            valueText: item.valueText ?? null,
            valueNumber: item.valueNumber ?? null,
            valueBoolean: item.valueBoolean ?? null,
          });
        }

        // Replace product attribute mappings
        await tx.productAttributeValue.deleteMany({
          where: { productId },
        });

        for (const item of resolvedAttributes) {
          await tx.productAttributeValue.create({
            data: {
              productId,
              ...item,
            },
          });
        }
      }

      // B. Resolve product options and option values
      if (options !== undefined) {
        for (const option of options) {
          // Find or create ProductOption
          const productOption = await tx.productOption.upsert({
            where: {
              productId_slug: {
                productId,
                slug: option.slug,
              },
            },
            update: {
              name: option.name,
            },
            create: {
              productId,
              name: option.name,
              slug: option.slug,
            },
          });

          // Find or create ProductOptionValue
          for (let index = 0; index < option.values.length; index++) {
            const item = option.values[index];

            await tx.productOptionValue.upsert({
              where: {
                optionId_slug: {
                  optionId: productOption.id,
                  slug: item.slug,
                },
              },
              update: {
                value: item.value,
                sortOrder: item.sortOrder ?? index,
              },
              create: {
                optionId: productOption.id,
                value: item.value,
                slug: item.slug,
                sortOrder: item.sortOrder ?? index,
              },
            });
          }
        }
      }

      // C. Update main product
      return await tx.product.update({
        where: { id: productId },

        data: {
          ...(name !== undefined && { name }),
          ...(slug !== undefined && { slug }),
          ...(description !== undefined && { description }),
          ...(productType !== undefined && { productType }),
          ...(status !== undefined && { status }),
          ...(isFeatured !== undefined && { isFeatured }),

          ...(brandId !== undefined && {
            brand: brandId
              ? { connect: { id: brandId } }
              : { disconnect: true },
          }),

          ...(categoryIds !== undefined && {
            categories: {
              deleteMany: {},
              create: categoryIds.map((categoryId, index) => ({
                category: {
                  connect: { id: categoryId },
                },
                isPrimary: index === 0,
              })),
            },
          }),
        },

        include: {
          brand: true,
          categories: {
            include: { category: true },
          },
          productAttributes: {
            include: {
              attribute: true,
              attributeValue: true,
            },
          },
          productOptions: {
            include: {
              values: {
                orderBy: { sortOrder: "asc" },
              },
            },
          },
        },
      });
    });

    // 9. Success response
    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: updatedProduct,
    });
  } catch (error) {
    console.error("Update Product Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message:
          "A product or related record with this unique value already exists",
        fields: error.meta?.target,
      });
    }

    if (error.code === "P2003") {
      return res.status(400).json({
        success: false,
        message: "Invalid brand, category, attribute or attribute value ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: error.message,
    });
  }
};

const addProductAttributes = async (req, res) => {
  try {
    const { productId } = req.params;
    const { attributes } = req.body;

    const result = await prisma.productAttributeValue.createMany({
      data: attributes.map((item) => ({
        productId,
        attributeId: item.attributeId,
        attributeValueId: item.attributeValueId || null,
        valueText: item.valueText ?? null,
        valueNumber: item.valueNumber ?? null,
        valueBoolean: item.valueBoolean ?? null,
      })),
    });

    res.status(201).json({
      success: true,
      message: "Product attributes added successfully",
      count: result.count,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getOptionValues = async (req, res) => {
  try {
    const { productId } = req.params;

    const result = await prisma.productOption.findMany({
      where: {
        productId,
      },
      include: {
        values: true,
      },
    });

    res.status(201).json({
      success: true,
      message: "Option fetched successfully",
      data: result,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const createProductOptions = async (req, res) => {
  try {
    const { productId } = req.params;
    const { options } = req.body;

    const result = await prisma.productOption.createMany({
      data: options.map((option) => ({
        productId,
        name: option.name,
        slug: option.name.toLowerCase().trim().replace(/\s+/g, "-"),
      })),
    });

    res.status(201).json({
      success: true,
      message: "Product options created successfully",
      count: result.count,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const createOptionValues = async (req, res) => {
  try {
    const { optionId } = req.params;
    const { values } = req.body;

    const result = await prisma.productOptionValue.createMany({
      data: values.map((value, index) => ({
        optionId,
        value,
        sortOrder: index,
        slug: value.toLowerCase().trim().replace(/\s+/g, "-"),
      })),
    });

    res.status(201).json({
      success: true,
      message: "Option values created successfully",
      count: result.count,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const createProductVariants = async (req, res) => {
  try {
    const { productId } = req.params;
    const { variants } = req.body;

    // 1. Basic validation
    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    if (!Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one variant is required",
      });
    }

    // 2. Check product existence and get its options
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        productOptions: {
          include: {
            values: true,
          },
        },
        productVariants: {
          include: {
            options: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.productOptions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please create product options before creating variants",
      });
    }

    // 3. Collect all option value IDs
    const optionValueIds = [
      ...new Set(variants.flatMap((variant) => variant.optionValueIds || [])),
    ];

    // 4. Fetch option values and verify ownership
    const optionValues = await prisma.productOptionValue.findMany({
      where: {
        id: { in: optionValueIds },
      },
      include: {
        option: true,
      },
    });

    const optionValueMap = new Map(optionValues.map((item) => [item.id, item]));

    if (optionValues.length !== optionValueIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more option value IDs are invalid",
      });
    }

    const productOptionIds = new Set(
      product.productOptions.map((option) => option.id),
    );

    const expectedOptionCount = product.productOptions.length;

    const submittedCombinations = new Set();

    // 5. Validate each variant
    for (const variant of variants) {
      if (!variant.sku || !Array.isArray(variant.optionValueIds)) {
        return res.status(400).json({
          success: false,
          message: "SKU and optionValueIds are required",
        });
      }

      if (variant.optionValueIds.length !== expectedOptionCount) {
        return res.status(400).json({
          success: false,
          message: `Each variant must select exactly ${expectedOptionCount} option values`,
        });
      }

      const selectedOptionIds = new Set();

      for (const valueId of variant.optionValueIds) {
        const optionValue = optionValueMap.get(valueId);

        if (!optionValue) {
          return res.status(400).json({
            success: false,
            message: `Invalid option value: ${valueId}`,
          });
        }

        if (!productOptionIds.has(optionValue.optionId)) {
          return res.status(400).json({
            success: false,
            message: "Option value does not belong to this product",
          });
        }

        if (selectedOptionIds.has(optionValue.optionId)) {
          return res.status(400).json({
            success: false,
            message:
              "A variant cannot have multiple values for the same option",
          });
        }

        selectedOptionIds.add(optionValue.optionId);
      }

      if (selectedOptionIds.size !== expectedOptionCount) {
        return res.status(400).json({
          success: false,
          message: "Every product option must have one selected value",
        });
      }

      // Validate price
      if (
        !variant.price ||
        !Number.isFinite(Number(variant.price.price)) ||
        Number(variant.price.price) <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: `Valid price is required for SKU ${variant.sku}`,
        });
      }

      if (
        variant.price.compareAtPrice != null &&
        (!Number.isFinite(Number(variant.price.compareAtPrice)) ||
          Number(variant.price.compareAtPrice) < Number(variant.price.price))
      ) {
        return res.status(400).json({
          success: false,
          message: `Compare-at price must be greater than or equal to selling price for SKU ${variant.sku}`,
        });
      }

      // Validate inventory
      if (
        variant.inventory !== undefined &&
        !Array.isArray(variant.inventory)
      ) {
        return res.status(400).json({
          success: false,
          message: "Inventory must be an array",
        });
      }

      for (const stock of variant.inventory || []) {
        if (
          !stock.warehouseId ||
          !Number.isInteger(stock.quantity) ||
          stock.quantity < 0
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid inventory data for SKU ${variant.sku}`,
          });
        }
      }

      // Detect duplicate combinations in the request
      const combinationKey = [...variant.optionValueIds].sort().join("|");

      if (submittedCombinations.has(combinationKey)) {
        return res.status(409).json({
          success: false,
          message: "Duplicate variant combination in request",
        });
      }

      submittedCombinations.add(combinationKey);

      // Check existing variants
      const existingCombination = product.productVariants.find((existing) => {
        const existingIds = existing.options
          .map((item) => item.optionValueId)
          .sort();

        return (
          existingIds.length === variant.optionValueIds.length &&
          existingIds.every(
            (id, index) => id === [...variant.optionValueIds].sort()[index],
          )
        );
      });

      if (existingCombination) {
        return res.status(409).json({
          success: false,
          message: `Variant combination already exists for SKU ${existingCombination.sku}`,
        });
      }
    }

    // 6. Create variants and related records in one transaction
    const createdVariants = await prisma.$transaction(async (tx) => {
      const results = [];

      for (const variant of variants) {
        const createdVariant = await tx.productVariant.create({
          data: {
            productId,
            sku: variant.sku,
            barcode: variant.barcode || null,
            weight: variant.weight ?? null,
            isActive: variant.isActive ?? true,

            options: {
              create: variant.optionValueIds.map((optionValueId) => ({
                optionValue: {
                  connect: { id: optionValueId },
                },
              })),
            },

            productPrices: {
              create: {
                price: variant.price.price,
                compareAtPrice: variant.price.compareAtPrice ?? null,
                currency: variant.price.currency || "INR",
              },
            },

            inventories: {
              create: (variant.inventory || []).map((stock) => ({
                warehouse: {
                  connect: { id: stock.warehouseId },
                },
                quantity: stock.quantity,
              })),
            },

            productImages: {
              create: (variant.images || []).map((image, index) => ({
                productId,
                imageUrl: image.imageUrl,
                altText: image.altText || null,
                sortOrder: image.sortOrder ?? index,
                isPrimary: image.isPrimary ?? index === 0,
              })),
            },
          },

          include: {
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
            inventories: {
              include: {
                warehouse: true,
              },
            },
          },
        });

        results.push(createdVariant);
      }

      return results;
    });

    return res.status(201).json({
      success: true,
      message: "Product variants created successfully",
      count: createdVariants.length,
      data: createdVariants,
    });
  } catch (error) {
    console.error("Create Product Variants Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "SKU, barcode, or another unique value already exists",
        fields: error.meta?.target,
      });
    }

    if (error.code === "P2003" || error.code === "P2025") {
      return res.status(400).json({
        success: false,
        message: "Invalid product, option value, or warehouse ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create product variants",
      error: error.message,
    });
  }
};

const createVariantPrice = async (req, res) => {
  try {
    const { variantId } = req.params;

    const { price, compareAtPrice, currency } = req.body;

    const variantPrice = await prisma.productPrice.create({
      data: {
        variantId,
        price,
        compareAtPrice: compareAtPrice || null,
        currency: currency || "INR",
      },
    });

    res.status(201).json({
      success: true,
      message: "Variant price created successfully",
      data: variantPrice,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const addProductImages = async (req, res) => {
  try {
    const { productId } = req.params;
    const { images } = req.body;

    const result = await prisma.productImage.createMany({
      data: images.map((image, index) => ({
        productId,
        url: image.url,
        altText: image.altText || null,
        sortOrder: index,
      })),
    });

    res.status(201).json({
      success: true,
      message: "Product images added successfully",
      count: result.count,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const addVariantInventory = async (req, res) => {
  try {
    const { variantId } = req.params;
    const { warehouseId, quantity } = req.body;

    const inventory = await prisma.inventory.create({
      data: {
        variantId,
        warehouseId,
        quantity,
        reservedQuantity: 0,
      },
    });

    res.status(201).json({
      success: true,
      message: "Inventory added successfully",
      data: inventory,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const { productId } = req.params;
    // console.log('productId',productId)
    const isValidUUID =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        productId,
      );

    // if (!isValidUUID) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Invalid product ID",
    //   });
    // }

    const product = await prisma.product.findUnique({
      where: {
        ...(isValidUUID ? { id: productId } : { slug: productId }),
      },
      include: {
        brand: true,

        categories: {
          include: {
            category: true,
          },
        },

        productAttributes: {
          include: {
            attribute: true,
            attributeValue: true,
          },
        },

        productOptions: {
          include: {
            values: true,
          },
        },

        productVariants: {
          include: {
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
            productImages: true,

            inventories: {
              include: {
                warehouse: true,
              },
            },
          },
        },

        productImages: true,
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      categoryId,
      attributes,
      minPrice,
      maxPrice,
      sort = "newest",
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    const skip = (pageNumber - 1) * limitNumber;

    const where = {};

    // Search by product name or description
    if (search) {
      where.OR = [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    // Filter by product status
    if (status) {
      where.status = status;
    }

    // Filter by category
    if (categoryId) {
      where.categories = {
        some: {
          categoryId,
        },
      };
    }

    // Price range filter
    if (minPrice || maxPrice) {
      const priceFilter = {};

      if (minPrice) {
        priceFilter.gte = Number(minPrice);
      }

      if (maxPrice) {
        priceFilter.lte = Number(maxPrice);
      }

      where.productVariants = {
        some: {
          productPrices: {
            some: {
              price: priceFilter,
            },
          },
        },
      };
    }

    let orderBy = { createdAt: "desc" };

    switch (sort) {
      case "oldest":
        orderBy = { createdAt: "asc" };
        break;

      case "name_asc":
        orderBy = { name: "asc" };
        break;

      case "name_desc":
        orderBy = { name: "desc" };
        break;

      default:
        orderBy = { createdAt: "desc" };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limitNumber,
        orderBy,
        include: {
          brand: true,
          categories: {
            include: {
              category: true,
            },
          },
          productImages: true,
          productVariants: true,
        },
      }),

      prisma.product.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      },
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const productVarients = async (req, res) => {
  try {
    const { variant } = req.query;

    console.log(variant);

    const product = variant
      ? await prisma.productVariant.findUnique({
          where: {
            id: variant,
          },
          include: {
            product: true,
          },
        })
      : await prisma.productVariant.findMany({
          include: {
            product: true,
          },
        });

    console.log(product);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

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

    // 1. Validate filter
    if (!filter) {
      return res.status(400).json({
        success: false,
        message: "Filter is required",
      });
    }

    let parsedFilter;

    try {
      parsedFilter = JSON.parse(filter);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid filter JSON",
      });
    }

    const { category = [], attribute = {} } = parsedFilter;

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
          sku: variant.sku,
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
    console.error("Get Filtered Product Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createProduct,
  addProductAttributes,
  createProductOptions,
  createOptionValues,
  createProductVariants,
  createVariantPrice,
  addProductImages,
  addVariantInventory,
  getProductById,
  getProducts,
  productVarients,
  getOptionValues,
  getFilteredProduct,
  updateProduct,
};
