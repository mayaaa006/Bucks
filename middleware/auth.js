import { verifyToken } from "../lib/jwt.js";

function requireAuth(req, res, next) {
  const token = req.cookies.token;
  if (token) {
    try {
      const decoded = verifyToken(token);
      req.id = decoded.id;
      next();
    } catch (error) {
      console.log(error);
      return res.status(401).json({
        success: false,
        message: "auth error",
      });
    }
  } else {
    return res.status(401).json({
      success: false,
      message: "auth error",
    });
  }
}

export default requireAuth;
