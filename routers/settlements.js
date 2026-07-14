import express from "express";
import requireAuth from "../middleware/auth.js";
import { getGroupMemberIds } from "../lib/groupHelpers.js";
import { prisma } from "../lib/prisma.js";

const router = express.Router();

router.post("/groups/:id/settlements", requireAuth, async (req, res) => {
  const groupId = Number(req.params.id);
  const paidBy = Number(req.body.paidBy);
  const paidTo = Number(req.body.paidTo);
  const amount = Number(req.body.amount);

  const memberIds = await getGroupMemberIds(groupId);
  if (!memberIds.includes(paidBy) || !memberIds.includes(paidTo)) {
    res.status(403).json({
      success: false,
      message: "Forbidden, User not member of group",
    });
    return;
  }

  if (amount > 0) {
    const settlement = await prisma.settlement.create({
      data: {
        groupId: groupId,
        paidBy: paidBy,
        paidTo: paidTo,
        amount: amount,
      },
    });

    res.status(200).json({
      success: true,
      settlement: settlement,
    });
    return;
  } else {
    res.status(400).json({
      success: false,
      message: "Not enough amount to settle",
    });
  }
});

router.get("/groups/:id/settlements", requireAuth, async (req, res) => {
  const groupId = Number(req.params.id);
  const memberIds = await getGroupMemberIds(groupId);

  if (!memberIds.includes(req.id)) {
    res.status(403).json({
      success: false,
      message: "Forbidden, User not member of group",
    });
    return;
  }

  const settlement = await prisma.settlement.findMany({
    where: {
      groupId: groupId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const mySettlement = settlement.filter((s) => {
    return s.paidBy === req.id || s.paidTo === req.id;
  });

  return res.status(200).json({
    settlement: mySettlement,
  });
});

router.delete("/settlements/:id", requireAuth, async (req, res) => {
  try {
    const settlementId = Number(req.params.id);
    const userId = Number(req.id);

    const settlement = await prisma.settlement.findUnique({
      where: { id: settlementId },
      include: { groupName: true }, // Need the group to check the creator
    });

    if (!settlement) {
      return res.status(404).json({ message: "Settlement not found" });
    }

    // Only allow deletion if the user paid, received, or created the group
    if (
      userId !== settlement.paidBy &&
      userId !== settlement.paidTo &&
      userId !== settlement.groupName.createdBy
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await prisma.settlement.delete({
      where: { id: settlementId },
    });

    res.status(200).json({ message: "Settlement deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
