function calculateSplits(amount, splitType, splitData) {
  const n = splitData.length;

  if (splitType === "equal") {
    const baseShare = Math.floor((amount / n) * 100) / 100;
    const totalForOthers = baseShare * (n - 1);
    const firstPersonShare = Number((amount - totalForOthers).toFixed(2));

    const splits = splitData.map((userId, index) => {
      const shareAmount = index === 0 ? firstPersonShare : baseShare;
      return { userId: userId, amountOwed: shareAmount };
    });

    return splits;
  } else if (splitType === "exact") {
    let sum = 0;
    splitData.forEach((element) => {
      sum += element.value; // FIX: Changed from element.amount
    });

    if (Math.abs(sum - amount) > 0.01) {
      throw new Error("Exact amounts must sum to the total expense amount");
    }

    const splits = splitData.map((id) => {
      return { userId: id.userId, amountOwed: id.value }; // FIX: Changed from id.amount
    });

    return splits;
  } else if (splitType === "percentage") {
    let percentageSum = 0;
    splitData.forEach((element) => {
      percentageSum += element.value; // FIX: Changed from element.percentage
    });

    if (Math.abs(percentageSum - 100) > 0.01) {
      throw new Error("Percentages must sum to 100");
    }

    const splits = [];
    let runningTotal = 0;

    for (let i = 0; i < splitData.length - 1; i++) {
      const person = splitData[i];
      const rawShare = (person.value / 100) * amount; // FIX: Changed from person.percentage
      const roundedShare = Math.floor(rawShare * 100) / 100;

      splits.push({ userId: person.userId, amountOwed: roundedShare });
      runningTotal += roundedShare;
    }

    const lastPerson = splitData[splitData.length - 1];
    const lastShare = Number((amount - runningTotal).toFixed(2));
    splits.push({ userId: lastPerson.userId, amountOwed: lastShare });

    return splits;
  } else if (splitType === "shares") {
    let totalShares = 0;
    splitData.forEach((element) => {
      totalShares += element.value; // FIX: Changed from element.shares
    });

    const splits = [];
    let runningTotal = 0;

    for (let i = 0; i < splitData.length - 1; i++) {
      const person = splitData[i];
      const rawShare = (person.value / totalShares) * amount; // FIX: Changed from person.shares
      const roundedShare = Math.floor(rawShare * 100) / 100;

      splits.push({ userId: person.userId, amountOwed: roundedShare });
      runningTotal += roundedShare;
    }

    const lastPerson = splitData[splitData.length - 1];
    const lastShare = Number((amount - runningTotal).toFixed(2));
    splits.push({ userId: lastPerson.userId, amountOwed: lastShare });

    return splits;
  } else {
    throw new Error("Unknown split type");
  }
}

export { calculateSplits };
