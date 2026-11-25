const prisma = require("../config/database");

const getCategory = async (req, res) => {
  try {
    const { id } = req.query;

    const categories = await prisma.category.findMany({
      where: id ? { id } : undefined,

      include: {
        parent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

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
      },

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

const createCategory = async (req, res) => {
  try {
    let {
      name,
      slug,
      description,
      imageUrl,
      parentId,
      attributeIds = [],
      sortOrder = 0,
    } = req.body;

    // 1. Required field validation
    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Category name and slug are required",
      });
    }

    if (typeof name !== "string" || typeof slug !== "string") {
      return res.status(400).json({
        success: false,
        message: "Name and slug must be strings",
      });
    }

    if (!Number(sortOrder) || sortOrder < 0) {
      return res.status(400).json({
        success: false,
        message: "sortOrder must be a non-negative integer",
      });
    }

    const categoryName = name.trim();
    const categorySlug = slug.trim().toLowerCase();

    if (!categoryName || !categorySlug) {
      return res.status(400).json({
        success: false,
        message: "Category name and slug cannot be empty",
      });
    }

    // 2. Validate attributeIds
    if (!Array.isArray(attributeIds)) {
      return res.status(400).json({
        success: false,
        message: "attributeIds must be an array",
      });
    }

    if (attributeIds.some((id) => typeof id !== "string" || !id.trim())) {
      return res.status(400).json({
        success: false,
        message: "Invalid attribute ID provided",
      });
    }

    // 3. Check duplicate slug
    const existingCategory = await prisma.category.findUnique({
      where: {
        slug: categorySlug,
      },
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "Category with this slug already exists",
      });
    }

    // 4. Validate parent category
    if (parentId) {
      const parentCategory = await prisma.category.findUnique({
        where: {
          id: parentId,
        },
      });

      if (!parentCategory) {
        return res.status(404).json({
          success: false,
          message: "Parent category not found",
        });
      }
    }

    // 5. Remove duplicate attribute IDs
    const uniqueAttributeIds = [...new Set(attributeIds)];

    // 6. Validate attribute IDs
    if (uniqueAttributeIds.length > 0) {
      const existingAttributes = await prisma.attribute.findMany({
        where: {
          id: {
            in: uniqueAttributeIds,
          },
        },
        select: {
          id: true,
        },
      });

      if (existingAttributes.length !== uniqueAttributeIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more attribute IDs are invalid",
        });
      }
    }
    sortOrder = +sortOrder;
    // 7. Create category and category attributes transactionally
    const category = await prisma.$transaction(async (tx) => {
      const newCategory = await tx.category.create({
        data: {
          name: categoryName,
          slug: categorySlug,
          description,
          imageUrl,
          parentId: parentId || null,
          sortOrder,
        },
      });

      // Create category attributes only when IDs are provided
      if (uniqueAttributeIds.length > 0) {
        await tx.categoryAttribute.createMany({
          data: uniqueAttributeIds.map((attributeId) => ({
            categoryId: newCategory.id,
            attributeId,
          })),
        });
      }

      // Return category with parent and assigned attributes
      return await tx.category.findUnique({
        where: {
          id: newCategory.id,
        },
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          attributes: {
            include: {
              attribute: true,
            },
          },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    console.error("Create Category Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Category slug already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating category",
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const { name, description, imageUrl, parentId, attributeIds, sortOrder } =
      req.body;

    // 1. Validate category ID
    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required",
      });
    }

    // 2. Check whether category exists
    const existingCategory = await prisma.category.findUnique({
      where: {
        id: categoryId,
      },
    });

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // 3. Prepare update data
    const updateData = {};

    // Name
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Category name must be a non-empty string",
        });
      }

      updateData.name = name.trim();
    }

    // Description
    if (description !== undefined) {
      updateData.description = description;
    }

    // Image URL
    if (imageUrl !== undefined) {
      updateData.imageUrl = imageUrl;
    }

    // Parent category
    if (parentId !== undefined) {
      if (parentId === categoryId) {
        return res.status(400).json({
          success: false,
          message: "A category cannot be its own parent",
        });
      }

      if (parentId) {
        const parentCategory = await prisma.category.findUnique({
          where: {
            id: parentId,
          },
        });

        if (!parentCategory) {
          return res.status(404).json({
            success: false,
            message: "Parent category not found",
          });
        }

        // Prevent circular hierarchy
        let currentParent = parentCategory;

        while (currentParent) {
          if (currentParent.id === categoryId) {
            return res.status(400).json({
              success: false,
              message: "Circular category hierarchy is not allowed",
            });
          }

          if (!currentParent.parentId) break;

          currentParent = await prisma.category.findUnique({
            where: {
              id: currentParent.parentId,
            },
            select: {
              id: true,
              parentId: true,
            },
          });
        }
      }

      // null or empty string removes parent
      updateData.parentId = parentId || null;
    }

    // Sort order
    if (sortOrder !== undefined) {
      const parsedSortOrder = Number(sortOrder);

      if (!Number.isInteger(parsedSortOrder) || parsedSortOrder < 0) {
        return res.status(400).json({
          success: false,
          message: "sortOrder must be a non-negative integer",
        });
      }

      updateData.sortOrder = parsedSortOrder;
    }

    // 4. Validate attribute IDs
    let uniqueAttributeIds;

    if (attributeIds !== undefined) {
      if (!Array.isArray(attributeIds)) {
        return res.status(400).json({
          success: false,
          message: "attributeIds must be an array",
        });
      }

      if (attributeIds.some((id) => typeof id !== "string" || !id.trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid attribute ID provided",
        });
      }

      uniqueAttributeIds = [...new Set(attributeIds)];

      if (uniqueAttributeIds.length > 0) {
        const existingAttributes = await prisma.attribute.findMany({
          where: {
            id: {
              in: uniqueAttributeIds,
            },
          },
          select: {
            id: true,
          },
        });

        if (existingAttributes.length !== uniqueAttributeIds.length) {
          return res.status(400).json({
            success: false,
            message: "One or more attribute IDs are invalid",
          });
        }
      }
    }

    // 5. Update category transactionally
    const category = await prisma.$transaction(async (tx) => {
      // Update category fields
      if (Object.keys(updateData).length > 0) {
        await tx.category.update({
          where: {
            id: categoryId,
          },
          data: updateData,
        });
      }

      // Replace category attributes only if attributeIds is provided
      if (uniqueAttributeIds !== undefined) {
        await tx.categoryAttribute.deleteMany({
          where: {
            categoryId,
          },
        });

        if (uniqueAttributeIds.length > 0) {
          await tx.categoryAttribute.createMany({
            data: uniqueAttributeIds.map((attributeId) => ({
              categoryId,
              attributeId,
            })),
          });
        }
      }

      // Return updated category
      return await tx.category.findUnique({
        where: {
          id: categoryId,
        },
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          attributes: {
            include: {
              attribute: true,
            },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Update Category Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Category already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating category",
    });
  }
};

const getAllFilter = async (req, res) => {
  try {
    const attributes = await prisma.attribute.findMany({
      where: {
        isFilterable: true,
      },

      orderBy: {
        name: "asc",
      },

      select: {
        id: true,
        name: true,
        slug: true,
        dataType: true,
        isFilterable: true,
        isSearchable: true,

        values: {
          orderBy: {
            sortOrder: "asc",
          },
          select: {
            id: true,
            value: true,
            slug: true,
            sortOrder: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Filters fetched successfully",
      total: attributes.length,
      data: attributes,
    });
  } catch (error) {
    console.error("Get All Filter Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch filters",
      error: error.message,
    });
  }
};

module.exports = { createCategory, getCategory, updateCategory, getAllFilter };
