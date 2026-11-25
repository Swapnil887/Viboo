const prisma = require("../config/database");

const createBrand = async (req, res) => {
  try {
    const { name, slug, logoUrl } = req.body;

    console.log({ name, slug, logoUrl });

    if (!name || !slug || !logoUrl) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const brand = await prisma.brand.create({
      data: {
        name,
        slug,
        logoUrl,
      },
    });

    res.status(201).json({
      success: true,
      message: "Brand created successfully",
      data: brand,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getBrands = async (req, res) => {
  try {
    const brands = await prisma.brand.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    res.status(200).json({
      success: true,
      count: brands.length,
      data: brands,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createBrand,
  getBrands,
};
