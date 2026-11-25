const prisma = require("../config/database");

const getWarehouse = async (req, res) => {
  try {
    const warehouse = await prisma.warehouse.findMany();

    res.status(201).json({
      success: true,
      message: "Warehouse fetched successfully",
      data: warehouse,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const createWarehouse = async (req, res) => {
  try {
    const { name, code, address } = req.body;

    const warehouse = await prisma.warehouse.create({
      data: {
        name,
        code,
        address,
      },
    });

    res.status(201).json({
      success: true,
      message: "Warehouse created successfully",
      data: warehouse,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = { createWarehouse, getWarehouse };
