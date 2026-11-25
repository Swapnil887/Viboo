const prisma = require("../config/database");

const getCategoryAttributeValue = async (req, res) => {
  try {
    const categoryIds = req.query.categoryIds;

    const ids = Array.isArray(categoryIds)
      ? categoryIds
      : categoryIds?.split(",").filter(Boolean);

    const attributes = await prisma.categoryAttribute.findMany({
      where: ids?.length
        ? {
            categoryId: {
              in: ids,
            },
          }
        : undefined,

      include: {
        attribute: {
          include: {
            values: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      count: attributes.length,
      data: attributes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
const assignAttributesToCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { attributes } = req.body;

    const result = await prisma.categoryAttribute.createMany({
      data: attributes.map((attribute, index) => ({
        categoryId,
        attributeId: attribute.attributeId,
        isRequired: attribute.isRequired ?? false,
        isFilterable: attribute.isFilterable ?? true,
        sortOrder: index,
      })),
    });

    res.status(201).json({
      success: true,
      message: "Attributes assigned to category successfully",
      count: result.count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = { assignAttributesToCategory, getCategoryAttributeValue };
