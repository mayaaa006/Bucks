import express from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma.js";
import { createToken } from "../lib/jwt.js";
import requireAuth from "../middleware/auth.js";

const router = express.Router();
const saltRounds = 10;

//SIGNUP
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  const hash = await bcrypt.hash(password, saltRounds);

  const user = await prisma.user.findUnique({
    where: { email: email },
  });

  if (user) {
    console.log("user already exists");
    res.status(500).json({
      success: false,
      message: "User already exists",
    });
  } else {
    const newUser = await prisma.user.create({
      data: {
        email: email,
        name: name,
        password: hash,
      },
    });
    const token = createToken(newUser);
    res.cookie("token", token, { httpOnly: true });
    res.status(200).json({
      success: true,
      message: "User data added successfully",
      // FIX: Send the user data back to the frontend
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
      },
    });
  }
});

//LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({
    where: { email: email },
  });

  if (user) {
    const result = await bcrypt.compare(password, user.password);

    if (result) {
      const token = createToken(user);
      res.cookie("token", token, { httpOnly: true });
      console.log("Access granted!");
      res.status(200).json({
        success: true,
        message: "User data retrieved successfully",
        // FIX: Send the user data back to the frontend
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } else {
      console.log("Access denied! Invalid credentials.");
      res.status(401).json({
        success: false,
        message: "invalid credentials",
      });
    }
  } else {
    console.log("Access denied! Invalid credentials.");
    res.status(401).json({
      success: false,
      message: "invalid credentials",
    });
  }
});

//USER AUTH FOR FUNCTIONS
router.get("/me", requireAuth, async (req, res) => {
  const id = req.id;
  const user = await prisma.user.findUnique({
    where: { id: id },
  });

  // FIX: Change 'user' to 'name' so the keys match the React state
  res.send({
    id: id,
    name: user.name,
    email: user.email,
  });
});

router.post("/logout", (req, res) => {
  res.clearCookie("token");

  res.status(200).json({ message: "Logged out successfully" });
});

export default router;
