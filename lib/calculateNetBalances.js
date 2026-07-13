function calculateNetBalances(expenses, settlements) {
  const balances = {};

  function ensureUser(id) {
    if (!balances[id]) {
      balances[id] = {
        totalPaid: 0,
        totalOwed: 0,
        settlementsReceived: 0,
        settlementsPaid: 0,
      };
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

  for (const settlement of settlements) {
    ensureUser(settlement.paidTo);
    balances[settlement.paidTo].settlementsReceived += Number(
      settlement.amount,
    );

    ensureUser(settlement.paidBy);
    balances[settlement.paidBy].settlementsPaid += Number(settlement.amount);
  }

  const netBalances = Object.entries(balances).map(([userId, b]) => ({
    userId: Number(userId),
    balance: Number(
      (
        b.totalPaid -
        b.totalOwed -
        b.settlementsReceived +
        b.settlementsPaid
      ).toFixed(2),
    ),
  }));

  return netBalances;
}

export { calculateNetBalances };
