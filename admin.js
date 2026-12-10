const createProduct = async (req, res) => {
  try {
    // const { products } = req.body;

    const products = [
    {
      "name": "Classic Blue Denim Jeans",
      "slug": "classic-blue-denim-jeans",
      "description": "Comfortable blue denim jeans for kids.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Blue", "slug": "blue"},
            {"value": "Black", "slug": "black"}
          ]
        }
      ]
    },
    {
      "name": "Slim Fit Black Jeans",
      "slug": "slim-fit-black-jeans",
      "description": "Stylish slim fit black denim jeans.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Black", "slug": "black"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Casual Denim Jeans",
      "slug": "kids-casual-denim-jeans",
      "description": "Everyday casual denim jeans for children.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Blue", "slug": "blue"},
            {"value": "Black", "slug": "black"}
          ]
        }
      ]
    },
    {
      "name": "Kids Regular Fit Jeans",
      "slug": "kids-regular-fit-jeans",
      "description": "Classic regular fit jeans for everyday comfort.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Blue", "slug": "blue"},
            {"value": "Black", "slug": "black"}
          ]
        }
      ]
    },
    {
      "name": "Adventure Printed T-Shirt",
      "slug": "adventure-printed-t-shirt",
      "description": "Soft cotton adventure printed t-shirt.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Classic Polo T-Shirt",
      "slug": "classic-polo-t-shirt",
      "description": "Comfortable cotton polo t-shirt for kids.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Sunshine Graphic T-Shirt",
      "slug": "sunshine-graphic-t-shirt",
      "description": "Fun graphic cotton t-shirt for everyday wear.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Striped T-Shirt",
      "slug": "kids-striped-t-shirt",
      "description": "Trendy striped cotton t-shirt for children.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Full Sleeve T-Shirt",
      "slug": "kids-full-sleeve-t-shirt",
      "description": "Full sleeve cotton t-shirt for kids.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Mini Explorer Backpack",
      "slug": "mini-explorer-backpack",
      "description": "Lightweight backpack for school and travel.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Travel Sling Bag",
      "slug": "kids-travel-sling-bag",
      "description": "Compact sling bag for little adventures.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Cute Cartoon School Bag",
      "slug": "cute-cartoon-school-bag",
      "description": "Fun cartoon backpack for young children.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Everyday Backpack",
      "slug": "kids-everyday-backpack",
      "description": "Everyday backpack with comfortable shoulder straps.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Everyday Baseball Cap",
      "slug": "everyday-baseball-cap",
      "description": "Comfortable baseball cap for sunny days.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Summer Bucket Hat",
      "slug": "summer-bucket-hat",
      "description": "Lightweight bucket hat for summer outings.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Casual Cotton Cap",
      "slug": "kids-casual-cotton-cap",
      "description": "Soft cotton cap for everyday kids fashion.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Everyday Cotton Joggers",
      "slug": "everyday-cotton-joggers",
      "description": "Soft cotton joggers for daily comfort.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Cotton Hoodie",
      "slug": "kids-cotton-hoodie",
      "description": "Warm and comfortable cotton hoodie for kids.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Cotton Shorts",
      "slug": "kids-cotton-shorts",
      "description": "Lightweight cotton shorts for everyday activities.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    },
    {
      "name": "Kids Casual Sweatshirt",
      "slug": "kids-casual-sweatshirt",
      "description": "Comfortable casual sweatshirt for children.",
      "categoryIds": ["60d680ac-124c-4fa8-a191-f8c0d2aa20e7"],
      "options": [
        {
          "name": "Size",
          "slug": "size",
          "values": [
            {"value": "2Y", "slug": "2y"},
            {"value": "3Y", "slug": "3y"}
          ]
        },
        {
          "name": "Color",
          "slug": "color",
          "values": [
            {"value": "Red", "slug": "red"},
            {"value": "Blue", "slug": "blue"}
          ]
        }
      ]
    }
  ]


    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Products must be a non-empty array",
      });
    }

    if (products.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Maximum 20 products allowed per request",
      });
    }

    // Validate all products before database insertion
    for (const product of products) {
      const {
        name,
        slug,
        categoryIds = [],
        attributes = [],
        options = [],
      } = product;

      if (!name || !slug) {
        return res.status(400).json({
          success: false,
          message: "Every product must have name and slug",
        });
      }

      if (
        !Array.isArray(categoryIds) ||
        !Array.isArray(attributes) ||
        !Array.isArray(options)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid arrays in product: ${name}`,
        });
      }

      for (const item of attributes) {
        if (!item.attributeId) {
          return res.status(400).json({
            success: false,
            message: `Missing attributeId in ${name}`,
          });
        }

        const count = [
          item.attributeValueId,
          item.valueText,
          item.valueNumber,
          item.valueBoolean,
        ].filter((v) => v !== undefined && v !== null).length;

        if (count !== 1) {
          return res.status(400).json({
            success: false,
            message: `Invalid attribute value in ${name}`,
          });
        }
      }

      for (const option of options) {
        if (!option.name || !option.slug ||
            !Array.isArray(option.values) ||
            option.values.length === 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid option in ${name}`,
          });
        }

        for (const value of option.values) {
          if (!value.value || !value.slug) {
            return res.status(400).json({
              success: false,
              message: `Invalid option value in ${name}`,
            });
          }
        }
      }
    }

    // Create all products in a single transaction
    const createdProducts = await prisma.$transaction(
      products.map((product) =>
        prisma.product.create({
          data: {
            name: product.name,
            slug: product.slug,
            description: product.description,
            productType: product.productType || "PHYSICAL",
            status: product.status || "DRAFT",
            isFeatured: product.isFeatured || false,

            ...(product.brandId && {
              brand: {
                connect: { id: product.brandId },
              },
            }),

            categories: {
              create: (product.categoryIds || []).map(
                (categoryId, index) => ({
                  category: {
                    connect: { id: categoryId },
                  },
                  isPrimary: index === 0,
                })
              ),
            },

            productAttributes: {
              create: (product.attributes || []).map((item) => ({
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

            productOptions: {
              create: (product.options || []).map((option) => ({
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
        })
      )
    );

    return res.status(201).json({
      success: true,
      message: "Products created successfully",
      count: createdProducts.length,
      data: createdProducts,
    });

  } catch (error) {
    console.error("Create Products Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Duplicate product or related unique value",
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
      message: "Failed to create products",
      error: error.message,
    });
  }
};
