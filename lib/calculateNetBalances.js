function calculateNetBalances(expenses) {
  const balances = {};

  function ensureUser(id) {
    if (!balances[id]) {
      balances[id] = { totalPaid: 0, totalOwed: 0 };
    }
  }

  for (const expense of expenses) {
    ensureUser(expense.paidBy);
    balances[expense.paidBy].totalPaid += Number(expense.amount);

    for (const split of expense.splits) {
      ensureUser(split.userId);
      balances[split.userId].totalOwed += Number(split.amountOwed);
    }
  }

  const netBalances = Object.entries(balances).map(([userId, b]) => ({
    userId: Number(userId),
    balance: b.totalPaid - b.totalOwed,
  }));

  return netBalances;
}

export { calculateNetBalances };
