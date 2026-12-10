const prisma = require("../config/database");

// Create Address
const createAddress = async (req, res) => {
  try {
    const {
      type,
      firstName,
      lastName,
      phone,
      addressLine1,
      addressLine2,
      landmark,
      city,
      state,
      postalCode,
      country,
      isDefault = false,
    } = req.body;

    // Validate required fields
    if (
      !firstName ||
      !phone ||
      !addressLine1 ||
      !city ||
      !state ||
      !postalCode
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required address fields",
      });
    }

    const address = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.address.updateMany({
          where: {
            userId: req.user.userId,
            isDefault: true,
          },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: req.user.userId,
          type: type || "BOTH",
          firstName,
          lastName: lastName || null,
          phone,
          addressLine1,
          addressLine2: addressLine2 || null,
          landmark: landmark || null,
          city,
          state,
          postalCode,
          country: country || "India",
          isDefault: Boolean(isDefault),
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Address created successfully",
      data: address,
    });
  } catch (error) {
    console.error("Create address error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create address",
    });
  }
};

const getAddresses = async (req, res) => {
  try {
    const addresses = await prisma.address.findMany({
      where: {
        userId: req.user.userId,
      },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    res.status(200).json({
      success: true,
      count: addresses.length,
      data: addresses,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await prisma.address.deleteMany({
      where: {
        id,
        userId: req.user.userId,
      },
    });

    if (result.count === 0) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("Delete address error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete address",
    });
  }
};

const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      type,
      firstName,
      lastName,
      phone,
      addressLine1,
      addressLine2,
      landmark,
      city,
      state,
      postalCode,
      country,
      isDefault,
    } = req.body;

    const existingAddress = await prisma.address.findFirst({
      where: {
        id,
        userId: req.user.userId,
      },
    });

    if (!existingAddress) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const address = await prisma.$transaction(async (tx) => {
      if (isDefault === true) {
        await tx.address.updateMany({
          where: {
            userId: req.user.userId,
            isDefault: true,
          },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id },
        data: {
          ...(type !== undefined && { type }),
          ...(firstName !== undefined && { firstName }),
          ...(lastName !== undefined && { lastName }),
          ...(phone !== undefined && { phone }),
          ...(addressLine1 !== undefined && { addressLine1 }),
          ...(addressLine2 !== undefined && { addressLine2 }),
          ...(landmark !== undefined && { landmark }),
          ...(city !== undefined && { city }),
          ...(state !== undefined && { state }),
          ...(postalCode !== undefined && { postalCode }),
          ...(country !== undefined && { country }),
          ...(isDefault !== undefined && { isDefault }),
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",
      data: address,
    });
  } catch (error) {
    console.error("Update address error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update address",
    });
  }
};

module.exports = {
   createAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
};
