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

  const balances = {};

  function ensureUser(id) {
    if (!balances[id]) {
      balances[id] = { totalPaid: 0, totalOwed: 0 };
    }
  }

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
    ensureUser(expense.paidBy);
    balances[expense.paidBy].totalPaid += Number(expense.amount);

    for (const split of expense.splits) {
      ensureUser(split.userId);
      balances[split.userId].totalOwed += Number(split.amountOwed);
      if (split.userId !== expense.paidBy) {
        ensureDebtEntry(split.userId, expense.paidBy);
        rawDebts[split.userId][expense.paidBy] += Number(split.amountOwed);
      }
    }
  }

  //console.log(JSON.stringify(rawDebts, null, 2));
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

      const forward = rawDebts[debtorId]?.[creditorId] || 0;
      const backward = rawDebts[creditorId]?.[debtorId] || 0;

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
      // if net === 0, they're settled with each other, no entry needed
    }
  }
  const netBalances = Object.entries(balances).map(([userId, b]) => ({
    userId: Number(userId),
    balance: b.totalPaid - b.totalOwed,
  }));
  res
    .status(200)
    .json({ netBalances: netBalances, pairwiseDebts: pairwiseDebts });
});

router.get("/users/me/balances", requireAuth, async (req, res) => {
  const userId = req.id;
  const memberships = await prisma.groupMember.findMany({
    where: { memberId: userId },
  });

  let totalPaid = 0;
  let totalOwed = 0;

  for (const membership of memberships) {
    const expenses = await prisma.expense.findMany({
      where: { groupId: membership.groupId },
      include: { splits: true },
    });

    for (const expense of expenses) {
      // fill this in
      if (expense.paidBy === userId) {
        totalPaid += Number(expense.amount);
      }
      const splits = expense.splits;
      splits.forEach((split) => {
        if (split.userId === userId) {
          totalOwed += Number(split.amountOwed);
        }
      });
    }
  }

  // compute netBalance and send response
  res.status(200).json({
    totalPaid: totalPaid,
    totalOwed: totalOwed,
    netBalance: totalPaid - totalOwed,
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

  const netBalances = calculateNetBalances(expenses);
  const transactions = simplifyDebts(netBalances);

  res.status(200).json({
    transactions: transactions,
  });
});

export default router;
