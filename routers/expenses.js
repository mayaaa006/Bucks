import express from "express";
import { prisma } from "../lib/prisma.js";
import requireAuth from "../middleware/auth.js";
import { getGroupMemberIds } from "../lib/groupHelpers.js";
import { calculateSplits } from "../lib/calculateSplits.js";

const router = express.Router();

router.post("/groups/:id/expenses", requireAuth, async (req, res) => {
  const { description, paidBy, splitType, splitData } = req.body;
  const groupId = Number(req.params.id);
  const amount = Number(req.body.amount);

  const memberIds = await getGroupMemberIds(groupId);

  if (!memberIds.includes(paidBy)) {
    return res.status(400).json({
      success: false,
      message: "paidBy is not a member of this group",
    });
  }

  // Extract user ids from splitData, regardless of shape
  const involvedUserIds =
    splitType === "equal" ? splitData : splitData.map((entry) => entry.userId);

  const allValid = involvedUserIds.every((userId) =>
    memberIds.includes(userId),
  );
  if (!allValid) {
    return res.status(400).json({
      success: false,
      message: "One or more users in the split are not members of this group",
    });
  }

  let splits;
  try {
    splits = calculateSplits(amount, splitType, splitData);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  const expense = await prisma.expense.create({
    data: {
      groupId: groupId,
      description: description,
      paidBy: paidBy,
      amount: amount,
    },
  });

  const splitsData = splits.map((split) => ({
    expenseId: expense.id,
    userId: split.userId,
    amountOwed: split.amountOwed,
  }));

  await prisma.expenseSplit.createMany({
    data: splitsData,
  });

  res.status(201).json({
    expense: expense,
    splits: splitsData,
  });
});

router.get("/groups/:id/expenses", requireAuth, async (req, res) => {
  const groupId = Number(req.params.id);
  const memberIds = await getGroupMemberIds(groupId);
  if (!memberIds.includes(req.id)) {
    return res.status(400).json({
      success: false,
      message: "user is not a member of this group",
    });
  }
  const expenses = await prisma.expense.findMany({
    where: {
      groupId: groupId,
    },
    include: { splits: true },
    orderBy: { createdAt: "desc" },
  });

  const myExpenses = expenses.filter((expense) => {
    return (
      expense.paidBy === req.id ||
      expense.splits.some((split) => split.userId === req.id)
    );
  });

  res.json({ expenses: myExpenses });
});

router.delete("/expenses/:id", requireAuth, async (req, res) => {
  const userId = Number(req.id);
  const expenseId = Number(req.params.id);
  const expense = await prisma.expense.findUnique({
    where: {
      id: expenseId,
    },
  });
  if (!expense) {
    return res
      .status(404)
      .json({ success: false, message: "Expense not found" });
  }
  const groupId = expense.groupId;
  const paidBy = expense.paidBy;

  const group = await prisma.group.findUnique({
    where: {
      id: groupId,
    },
  });

  const groupCreator = group.createdBy;

  if (userId !== groupCreator && userId !== paidBy) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }
  await prisma.$transaction([
    prisma.expenseSplit.deleteMany({ where: { expenseId: expenseId } }),
    prisma.expense.delete({ where: { id: expenseId } }),
  ]);

  res.status(200).json({ success: true, message: "Expense deleted" });
});

export default router;
