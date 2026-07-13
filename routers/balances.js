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

  const myPairwiseDebts = pairwiseDebts.filter((debt) => {
    return debt.from === req.id || debt.to === req.id;
  });

  const iOwe = myPairwiseDebts
    .filter((debt) => debt.from === req.id)
    .reduce((total, debt) => total + debt.amount, 0);

  const iAmOwe = myPairwiseDebts
    .filter((debt) => debt.to === req.id)
    .reduce((total, debt) => total + debt.amount, 0);

  res.status(200).json({
    iOwe: Number(iOwe.toFixed(2)),
    iAmOwed: Number(iAmOwe.toFixed(2)),
    pairwiseDebts: myPairwiseDebts,
  });
});

router.get("/users/me/balances", requireAuth, async (req, res) => {
  const userId = req.id;

  // Find all groups the user belongs to
  const memberships = await prisma.groupMember.findMany({
    where: { memberId: userId },
  });

  let totalIOwe = 0;
  let totalIAmOwed = 0;

  // Loop through every group to calculate strict pairwise netting
  for (const membership of memberships) {
    const expenses = await prisma.expense.findMany({
      where: { groupId: membership.groupId },
      include: { splits: true },
    });

    const settlements = await prisma.settlement.findMany({
      where: { groupId: membership.groupId },
    });

    // 1. Tally Raw Debts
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

    // 2. Tally Settlements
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

    // 3. Calculate Net Pairwise Debts for this group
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

    // 4. Filter for only the debts involving the logged-in user in this group
    const myPairwiseDebts = pairwiseDebts.filter((debt) => {
      return debt.from === userId || debt.to === userId;
    });

    // 5. Add them to the global running totals
    myPairwiseDebts.forEach((debt) => {
      if (debt.from === userId) {
        totalIOwe += debt.amount;
      }
      if (debt.to === userId) {
        totalIAmOwed += debt.amount;
      }
    });
  }

  // Send the completely separated totals back to the dashboard
  res.status(200).json({
    iOwe: Number(totalIOwe.toFixed(2)),
    iAmOwed: Number(totalIAmOwed.toFixed(2)),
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
  const myTransactions = transactions.filter((transaction) => {
    return transaction.to === req.id || transaction.from === req.id;
  });
  res.status(200).json({
    transactions: myTransactions,
  });
});

export default router;
