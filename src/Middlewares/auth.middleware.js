
const prisma = require("../config/database");
const jwt = require("jsonwebtoken");


const authenticateUser = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    // 1. Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );

    if (!decoded.userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    // 2. Verify user exists in database
   const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    console.log("Authenticated User:", user);

    // 3. Check user existence
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found",
      });
    }

    // 4. Check account status
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    // 5. Attach database-verified user information
    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    next();

  } catch (error) {
    // JWT errors
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token",
      });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication service error",
    });
  }
};

module.exports = authenticateUser;
