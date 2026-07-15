import express from "express";
import { prisma } from "../lib/prisma.js";
import requireAuth from "../middleware/auth.js";
import { getGroupMemberIds } from "../lib/groupHelpers.js";
import { calculateNetBalances } from "../lib/calculateNetBalances.js";
import { nanoid } from "nanoid";

const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  const name = req.body.name;
  const id = nanoid(5);
  const group = await prisma.group.create({
    data: {
      name: name,
      inviteCode: id,
      createdBy: req.id,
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

router.get("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const group = await prisma.group.findUnique({
    where: { id: id },
    include: {
      groupMembers: {
        include: {
          memberName: {
            select: { id: true, name: true, email: true },
          },
        },
      },
    },
  });
  if (!group) {
    return res.status(404).json({ success: false, message: "Group not found" });
  }

  const memberIds = await getGroupMemberIds(id);
  if (!memberIds.includes(req.id)) {
    return res
      .status(403)
      .json({ success: false, message: "You are not a member of this group" });
  }

  const members = group.groupMembers.map((member) => {
    return member.memberName;
  });
  res.status(200).json({
    id: group.id,
    name: group.name,
    inviteCode: group.inviteCode,
    createdBy: group.createdBy,
    members: members,
  });
});

router.delete("/:id/members/:userId", requireAuth, async (req, res) => {
  const groupId = Number(req.params.id);
  const userId = Number(req.params.userId);
  const group = await prisma.group.findUnique({ where: { id: groupId } });

  if (!group) {
    return res.status(404).json({ success: false, message: "Group not found" });
  }

  if (req.id === group.createdBy) {
    const deleted = await prisma.groupMember.delete({
      where: {
        memberId_groupId: {
          memberId: userId,
          groupId: groupId,
        },
      },
    });

    res.status(200).json({ success: true, message: "Member removed" });
  } else {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  const groupId = Number(req.params.id);
  const group = await prisma.group.findUnique({ where: { id: groupId } });

  if (!group) {
    return res.status(404).json({ success: false, message: "Group not found" });
  }

  if (req.id === group.createdBy) {
    await prisma.$transaction([
      prisma.groupMember.deleteMany({ where: { groupId: groupId } }),
      prisma.group.delete({ where: { id: groupId } }),
    ]);
    res.status(200).json({ success: true, message: "Group Deleted" });
  } else {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }
});

router.delete("/:id/leave", requireAuth, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const userId = Number(req.id);

    const group = await prisma.group.findUnique({
      where: { id: groupId },
    });

    if (!group) return res.status(404).json({ message: "Group doesn't exist" });

    const memberIds = await getGroupMemberIds(groupId);
    if (!memberIds.includes(userId)) {
      return res.status(403).json({ message: "Forbidden: Not a member" });
    }

    const expenses = await prisma.expense.findMany({
      where: { groupId: groupId },
      include: { splits: true },
    });

    const settlements = await prisma.settlement.findMany({
      where: { groupId: groupId },
    });

    // --- NEW STRICT PAIRWISE CHECK ---
    const rawDebts = {};
    for (const expense of expenses) {
      for (const split of expense.splits) {
        if (split.userId !== expense.paidBy) {
          if (!rawDebts[split.userId]) rawDebts[split.userId] = {};
          if (!rawDebts[split.userId][expense.paidBy])
            rawDebts[split.userId][expense.paidBy] = 0;
          rawDebts[split.userId][expense.paidBy] += Number(split.amountOwed);
        }
      }
    }

    const settlementAmounts = {};
    for (const settlement of settlements) {
      if (!settlementAmounts[settlement.paidBy])
        settlementAmounts[settlement.paidBy] = {};
      if (!settlementAmounts[settlement.paidBy][settlement.paidTo])
        settlementAmounts[settlement.paidBy][settlement.paidTo] = 0;
      settlementAmounts[settlement.paidBy][settlement.paidTo] += Number(
        settlement.amount,
      );
    }

    let hasUnsettledDebts = false;
    let totalUnresolved = 0;
    const processedPairs = new Set();
    function pairKey(a, b) {
      return [a, b].sort((x, y) => x - y).join("-");
    }

    for (const debtorId in rawDebts) {
      for (const creditorId in rawDebts[debtorId]) {
        const key = pairKey(debtorId, creditorId);
        if (processedPairs.has(key)) continue;
        processedPairs.add(key);

        const rawForward = rawDebts[debtorId]?.[creditorId] || 0;
        const rawBackward = rawDebts[creditorId]?.[debtorId] || 0;
        const settledForward = settlementAmounts[debtorId]?.[creditorId] || 0;
        const settledBackward = settlementAmounts[creditorId]?.[debtorId] || 0;

        const forward = rawForward - settledForward;
        const backward = rawBackward - settledBackward;
        const net = forward - backward;

        // If there is ANY unsettled debt between this pair
        if (Math.abs(net) > 0.01) {
          const actualDebtor = net > 0 ? Number(debtorId) : Number(creditorId);
          const actualCreditor =
            net > 0 ? Number(creditorId) : Number(debtorId);

          // If the leaving user is involved on EITHER side of this debt
          if (actualDebtor === userId || actualCreditor === userId) {
            hasUnsettledDebts = true;
            totalUnresolved += Math.abs(net);
          }
        }
      }
    }

    // BLOCK LEAVING IF INVOLVED IN ANY DEBTS
    if (hasUnsettledDebts) {
      return res.status(400).json({
        message: `You have Rs. ${totalUnresolved.toFixed(2)} in unresolved debts. Please settle all balances before leaving.`,
      });
    }
    // --- END STRICT CHECK ---

    if (group.createdBy === userId) {
      const otherMembers = await prisma.groupMember.findMany({
        where: {
          groupId: groupId,
          memberId: { not: userId },
        },
        orderBy: { id: "asc" },
      });

      if (otherMembers.length === 0) {
        return res.status(400).json({
          message: "You are the only member left. Delete the group instead.",
        });
      }

      const nextCreatorId = otherMembers[0].memberId;
      await prisma.group.update({
        where: { id: groupId },
        data: { createdBy: nextCreatorId },
      });
    }

    await prisma.groupMember.deleteMany({
      where: {
        groupId: groupId,
        memberId: userId,
      },
    });

    return res.status(200).json({ message: "Successfully left the squad" });
  } catch (error) {
    console.error("Error leaving group:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/:id/activity", requireAuth, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const userId = Number(req.id);

    // Verify membership
    const memberIds = await getGroupMemberIds(groupId);
    if (!memberIds.includes(userId)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Fetch both tables
    const [expenses, settlements] = await Promise.all([
      prisma.expense.findMany({ where: { groupId } }),
      prisma.settlement.findMany({ where: { groupId } }),
    ]);

    // Format expenses
    const formattedExpenses = expenses.map((exp) => ({
      id: exp.id,
      type: "expense",
      description: exp.description,
      amount: exp.amount,
      actorId: exp.paidBy,
      createdAt: exp.createdAt,
    }));

    // Format settlements
    const formattedSettlements = settlements.map((settle) => ({
      id: settle.id,
      type: "settlement",
      description: "Settled up",
      amount: settle.amount,
      actorId: settle.paidBy,
      recipientId: settle.paidTo,
      createdAt: settle.createdAt,
    }));

    // Merge and sort by newest first
    const activityFeed = [...formattedExpenses, ...formattedSettlements].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );

    res.status(200).json({ feed: activityFeed });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
