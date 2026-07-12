function simplifyDebts(netBalances) {
  const inPaise = netBalances.map((b) => ({
    userId: b.userId,
    balance: Math.round(b.balance * 100),
  }));

  // your turn: build `creditors` and `debtors` from `inPaise`, sorted correctly
  const creditors = [];
  const debtors = [];
  inPaise.forEach((person) => {
    if (person.balance > 0) {
      creditors.push(person);
    } else if (person.balance < 0) {
      debtors.push(person);
    }
  });

  creditors.sort((a, b) => b.balance - a.balance); // descending
  debtors.sort((a, b) => a.balance - b.balance); // aescending

  let i = 0;
  let j = 0;
  const transactions = [];

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    const amount = Math.min(Math.abs(debtor.balance), creditor.balance);

    // your turn: push a transaction, update both balances, advance pointers when someone hits 0
    transactions.push({
      from: debtor.userId,
      to: creditor.userId,
      amount: amount / 100,
    });
    debtor.balance += amount;
    creditor.balance -= amount;

    if (debtor.balance === 0) i++;
    if (creditor.balance === 0) j++;
  }

  return transactions;
}

export { simplifyDebts };
