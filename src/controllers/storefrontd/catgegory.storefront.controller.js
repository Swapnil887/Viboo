const prisma = require("../../config/database");

// helper function for getting all parent category
const getAllParentCategoryIds = async (categoryId) => {
  const categoryIds = [];
  let currentId = categoryId;

  while (currentId) {
    const category = await prisma.category.findUnique({
      where: {
        id: currentId,
      },
      select: {
        id: true,
        parentId: true,
      },
    });

    if (!category) break;

    categoryIds.push(category.id);
    currentId = category.parentId;
  }

  return [...new Set(categoryIds)];
};


// get all category list
const getCategoryProducts = async (req, res) => {
  try {
    const { id, slug, showcategoryparent=true,showAttributes } = req.query;

    console.log(showcategoryparent)

    const categories = await prisma.category.findMany({
      where: id ? { id } : slug ? { slug: slug } : undefined,

      ...(showcategoryparent=="true"?{include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        ...(showAttributes
          ? {
              attributes: {
                include: {
                  attribute: {
                    include: {
                      values: true,
                    },
                  },
                },
                orderBy: {
                  sortOrder: "asc",
                },
              },
            }
          : {}),
      }}:{}),

      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    if (id && categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: id ? categories[0] : categories,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


const getCategoryFilters = async (req, res) => {
  try {
    const { slug } = req.params;

    // 1. Validate slug
    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Category slug is required",
      });
    }

    // 2. Find category
    const category = await prisma.category.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        parentId: true,
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // 3. Get current category + all parent category IDs
    const categoryIds = await getAllParentCategoryIds(category.id);

    // 4. Fetch attributes assigned to these categories
    const categoryAttributes = await prisma.categoryAttribute.findMany({
      where: {
        categoryId: {
          in: categoryIds,
        },
      },
      include: {
        attribute: {
          include: {
            values: {
              orderBy: {
                value: "asc",
              },
            },
          },
        },
      },
    });

    // 5. Remove duplicate attributes
    const uniqueAttributes = new Map();

    for (const item of categoryAttributes) {
      if (!item.attribute) continue;

      if (!uniqueAttributes.has(item.attribute.id)) {
        uniqueAttributes.set(item.attribute.id, item.attribute);
      }
    }

    const filters = Array.from(uniqueAttributes.values());

    // 6. Response
    return res.status(200).json({
      success: true,
      message: "Category filters fetched successfully",
      data: {
        category,
        filters,
      },
    });
  } catch (error) {
    console.error("Get category filters error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports = {
  getCategoryProducts,
  getCategoryFilters,
};
