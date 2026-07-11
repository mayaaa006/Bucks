import express from "express";
import { prisma } from "../lib/prisma.js";
import requireAuth from "../middleware/auth.js";
import { nanoid } from "nanoid";

const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  const name = req.body.name;
  const id = nanoid(5);
  const group = await prisma.group.create({
    data: {
      name: name,
      inviteCode: id,
    },
  });

  const groupMember = await prisma.groupMember.create({
    data: {
      memberId: req.id,
      groupId: group.id,
    },
  });

  res.status(201).json({
    group: group,
  });
});

router.post("/groupMember", requireAuth, async (req, res) => {
  const userId = req.id;
  const groupCode = req.body.name;
  const group = await prisma.group.findUnique({
    where: { inviteCode: groupCode },
  });

  if (!group) {
    return res
      .status(404)
      .json({ success: false, message: "Invalid group code" });
  }

  try {
    const groupMember = await prisma.groupMember.create({
      data: { memberId: userId, groupId: group.id },
    });
    res.status(201).json({ groupMember: groupMember });
  } catch (error) {
    // check error.code === 'P2002' here, respond with 409 if so
    // otherwise, respond with a generic 500 for anything unexpected
    if (error.code === "P2002") {
      res.status(409).json({
        message: "user already in group",
      });
    } else {
      res.status(500).json({
        message: "Internal error",
      });
    }
  }
});

router.get("/", requireAuth, async (req, res) => {
  const memberships = await prisma.groupMember.findMany({
    where: { memberId: req.id },
    include: {
      groupName: {
        select: { id: true, name: true, inviteCode: true },
      },
    }, // pulls in the full related Group object
  });

  const groups = memberships.map((membership) => {
    return membership.groupName;
  });
  res.status(200).json({ groups: groups });
});

export default router;
