import express from "express";
import { prisma } from "../lib/prisma.js";
import requireAuth from "../middleware/auth.js";
import { getGroupMemberIds } from "../lib/groupHelpers.js";
import { calculateNetBalances } from "../lib/calculateNetBalances.js";
import { simplifyDebts } from "../lib/simplifyDebts.js";

const router = express.Router();

router.get("/groups/:id/balances", requireAuth, async (req, res) => {
  const groupId = Number(req.params.id);
  const groupMembers = await getGroupMemberIds(groupId);
  if (!groupMembers.includes(req.id)) {
    return res.status(403).json({
      message: "forbidden",
    });
  }
  const expenses = await prisma.expense.findMany({
    where: { groupId: groupId },
    include: { splits: true },
  });

  const settlements = await prisma.settlement.findMany({
    where: { groupId: groupId },
  });

  const rawDebts = {};

  function ensureDebtEntry(debtorId, creditorId) {
    if (!rawDebts[debtorId]) {
      rawDebts[debtorId] = {};
    }
    if (!rawDebts[debtorId][creditorId]) {
      rawDebts[debtorId][creditorId] = 0;
    }
  }

  for (const expense of expenses) {
    for (const split of expense.splits) {
      if (split.userId !== expense.paidBy) {
        ensureDebtEntry(split.userId, expense.paidBy);
        rawDebts[split.userId][expense.paidBy] += Number(split.amountOwed);
      }
    }
  }

  // NEW: tally settlements the same way, per pair
  const settlementAmounts = {};

  function ensureSettlementEntry(paidBy, paidTo) {
    if (!settlementAmounts[paidBy]) {
      settlementAmounts[paidBy] = {};
    }
    if (!settlementAmounts[paidBy][paidTo]) {
      settlementAmounts[paidBy][paidTo] = 0;
    }
  }

  for (const settlement of settlements) {
    ensureSettlementEntry(settlement.paidBy, settlement.paidTo);
    settlementAmounts[settlement.paidBy][settlement.paidTo] += Number(
      settlement.amount,
    );
  }

  const processedPairs = new Set();
  const pairwiseDebts = [];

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

      if (net > 0) {
        pairwiseDebts.push({
          from: Number(debtorId),
          to: Number(creditorId),
          amount: Number(net.toFixed(2)),
        });
      } else if (net < 0) {
        pairwiseDebts.push({
          from: Number(creditorId),
          to: Number(debtorId),
          amount: Number((-net).toFixed(2)),
        });
      }
    }
  }

  const netBalances = calculateNetBalances(expenses, settlements);
  res
    .status(200)
    .json({ netBalances: netBalances, pairwiseDebts: pairwiseDebts });
});

router.get("/users/me/balances", requireAuth, async (req, res) => {
  const userId = req.id;
  const memberships = await prisma.groupMember.findMany({
    where: { memberId: userId },
  });

  let netBalance = 0;

  for (const membership of memberships) {
    const expenses = await prisma.expense.findMany({
      where: { groupId: membership.groupId },
      include: { splits: true },
    });

    const settlements = await prisma.settlement.findMany({
      where: { groupId: membership.groupId },
    });

    const netBalances = calculateNetBalances(expenses, settlements);
    const userEntry = netBalances.find((b) => b.userId === userId);

    if (userEntry) {
      netBalance += userEntry.balance;
    }
  }

  res.status(200).json({
    netBalance: Number(netBalance.toFixed(2)),
  });
});

router.get("/groups/:id/settle-up", requireAuth, async (req, res) => {
  const userId = req.id;
  const groupId = Number(req.params.id);

  const groupMembers = await getGroupMemberIds(groupId);
  if (!groupMembers.includes(userId)) {
    return res.status(403).json({
      message: "forbidden",
    });
  }

  const expenses = await prisma.expense.findMany({
    where: { groupId: groupId },
    include: { splits: true },
  });

  const settlements = await prisma.settlement.findMany({
    where: { groupId: groupId },
  });

  const netBalances = calculateNetBalances(expenses, settlements);
  const transactions = simplifyDebts(netBalances);

  res.status(200).json({
    transactions: transactions,
  });
});

export default router;
