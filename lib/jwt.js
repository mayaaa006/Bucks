import dotenv from "dotenv";
import jwt from "jsonwebtoken";

dotenv.config();
const secret = process.env.JWT_SECRET;

function createToken(user) {
  const token = jwt.sign({ id: user.id }, secret, { expiresIn: "30d" });
  return token;
}

function verifyToken(token) {
  return jwt.verify(token, secret);
}

export { createToken, verifyToken };
