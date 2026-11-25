const prisma = require("../config/database");

const getAllAttributes = async (req, res) => {
  try {
    const { id } = req.query;

    // Fetch specific attribute if ID is provided
    if (id) {
      const attribute = await prisma.attribute.findUnique({
        where: {
          id,
        },
        include: {
          values: {
            orderBy: {
              sortOrder: "asc",
            },
          },
          categories: {
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
      });

      if (!attribute) {
        return res.status(404).json({
          success: false,
          message: "Attribute not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: attribute,
      });
    }

    // Otherwise fetch all attributes
    const attributes = await prisma.attribute.findMany({
      include: {
        values: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        categories: {
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: attributes.length,
      data: attributes,
    });
  } catch (error) {
    console.error("Get Attributes Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching attributes",
    });
  }
};

const createAttribute = async (req, res) => {
  try {
    const {
      name,
      slug,
      dataType,
      isFilterable = false,
      isSearchable = false,
      attributeValue = [],
    } = req.body;

    // 1. Basic validation
    if (!name || !slug || !dataType) {
      return res.status(400).json({
        success: false,
        message: "Name, slug and dataType are required",
      });
    }

    if (
      !Array.isArray(attributeValue) ||
      attributeValue.some((value) => typeof value !== "string" || !value.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "attributeValue must be an array of non-empty strings",
      });
    }

    // 2. Remove duplicate values
    const uniqueValues = [
      ...new Set(attributeValue.map((value) => value.trim())),
    ];

    // 3. Create attribute and its values transactionally
    const attribute = await prisma.$transaction(async (tx) => {
      const newAttribute = await tx.attribute.create({
        data: {
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          dataType,
          isFilterable: isFilterable == "true" ? true : false,
          isSearchable: isSearchable == "true" ? true : false,
        },
      });

      // Create attribute values if provided
      if (uniqueValues.length > 0) {
        await tx.attributeValue.createMany({
          data: uniqueValues.map((value, index) => ({
            attributeId: newAttribute.id,
            value,
            slug: value.toLowerCase().replace(/\s+/g, "-"),
            sortOrder: index,
          })),
        });
      }

      // Return attribute with its values
      return await tx.attribute.findUnique({
        where: {
          id: newAttribute.id,
        },
        include: {
          values: {
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Attribute created successfully",
      data: attribute,
    });
  } catch (error) {
    console.error("Create Attribute Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Attribute or attribute value already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating attribute",
    });
  }
};

const createAttributeValues = async (req, res) => {
  try {
    const { attributeId } = req.params;
    const { values } = req.body;

    const result = await prisma.attributeValue.createMany({
      data: values.map((value, index) => ({
        attributeId,
        value,
        slug: value.toLowerCase().replace(/\s+/g, "-"),
        sortOrder: index,
      })),
    });

    res.status(201).json({
      success: true,
      message: "Attribute values created successfully",
      count: result.count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateAttribute = async (req, res) => {
  try {
    const { attributeId } = req.params;

    const {
      name,
      dataType,
      isFilterable = false,
      isSearchable = false,
      attributeValue,
    } = req.body;

    // 1. Validate attribute ID
    if (!attributeId) {
      return res.status(400).json({
        success: false,
        message: "Attribute ID is required",
      });
    }

    // 2. Check whether attribute exists
    const existingAttribute = await prisma.attribute.findUnique({
      where: {
        id: attributeId,
      },
    });

    if (!existingAttribute) {
      return res.status(404).json({
        success: false,
        message: "Attribute not found",
      });
    }

    // 3. Validate name
    if (name !== undefined && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({
        success: false,
        message: "Name must be a non-empty string",
      });
    }

    // 4. Validate dataType
    if (dataType !== undefined) {
      if (typeof dataType !== "string" || !dataType.trim()) {
        return res.status(400).json({
          success: false,
          message: "Valid dataType is required",
        });
      }
    }

    console.log(isFilterable);
    // 5. Validate boolean fields

    // 6. Validate attribute values
    if (
      attributeValue !== undefined &&
      (!Array.isArray(attributeValue) ||
        attributeValue.some(
          (value) => typeof value !== "string" || !value.trim(),
        ))
    ) {
      return res.status(400).json({
        success: false,
        message: "attributeValue must be an array of non-empty strings",
      });
    }

    // 7. Prepare update data
    const updateData = {};

    if (name !== undefined) {
      updateData.name = name.trim();
    }

    if (dataType !== undefined) {
      updateData.dataType = dataType;
    }

    if (isFilterable !== undefined) {
      updateData.isFilterable = isFilterable == "true";
    }

    if (isSearchable !== undefined) {
      updateData.isSearchable = isSearchable == "true";
    }

    // 8. Remove duplicate attribute values
    const uniqueValues =
      attributeValue !== undefined
        ? [...new Set(attributeValue.map((value) => value.trim()))]
        : [];

    console.log("updatedData", updateData);

    // 9. Update transactionally
    const updatedAttribute = await prisma.$transaction(async (tx) => {
      // Update attribute details
      if (Object.keys(updateData).length > 0) {
        await tx.attribute.update({
          where: {
            id: attributeId,
          },
          data: updateData,
        });
      }

      // Replace all attribute values if provided
      if (attributeValue !== undefined) {
        // Delete existing values
        await tx.attributeValue.deleteMany({
          where: {
            attributeId,
          },
        });

        // Create only new values
        if (uniqueValues.length > 0) {
          await tx.attributeValue.createMany({
            data: uniqueValues.map((value, index) => ({
              attributeId,
              value,
              slug: value.toLowerCase().replace(/\s+/g, "-"),
              sortOrder: index,
            })),
          });
        }
      }

      // Return updated attribute with values
      return await tx.attribute.findUnique({
        where: {
          id: attributeId,
        },
        include: {
          values: {
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Attribute updated successfully",
      data: updatedAttribute,
    });
  } catch (error) {
    console.error("Update Attribute Error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Attribute or attribute value already exists",
      });
    }

    if (error.code === "P2003" || error.code === "P2014") {
      return res.status(409).json({
        success: false,
        message:
          "Cannot replace attribute values because existing values are being used by products",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating attribute",
    });
  }
};

module.exports = {
  createAttribute,
  createAttributeValues,
  getAllAttributes,
  updateAttribute,
};
