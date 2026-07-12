import { useState, useEffect, useContext } from "react";
import { api } from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Button from "./Button";

// NEW: Accept refreshKey and onSettle props
export default function SettleUp({ group, refreshKey, onSettle }) {
  const { user } = useContext(AuthContext);

  const [simplifiedTransactions, setSimplifiedTransactions] = useState([]);
  const [rawDebts, setRawDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState(""); // Track settlement errors

  const [showSimplified, setShowSimplified] = useState(true);

  // NEW: Add refreshKey to the dependency array
  useEffect(() => {
    if (group?.id) fetchSettlementData();
  }, [group?.id, refreshKey]);

  const fetchSettlementData = async () => {
    try {
      setLoading(true);
      const [settleRes, balancesRes] = await Promise.all([
        api.get(`/api/groups/${group.id}/settle-up`),
        api.get(`/api/groups/${group.id}/balances`),
      ]);

      setSimplifiedTransactions(settleRes.data.transactions);
      setRawDebts(balancesRes.data.pairwiseDebts);
    } catch (err) {
      setError("Failed to load settlement plan.");
    } finally {
      setLoading(false);
    }
  };

  const getMemberName = (userId) => {
    const name = group?.members.find((m) => m.id === userId)?.name || "Unknown";
    return name === user?.name ? "You" : name;
  };

  // NEW: The Settlement Logic
  const handleMarkAsSettled = async (tx) => {
    setActionError("");
    try {
      // Record a settlement as an expense where the debtor pays the creditor 100%
      await api.post(`/api/groups/${group.id}/expenses`, {
        description: "Payment (Settled Up)",
        amount: Number(tx.amount),
        paidBy: tx.from, // The person who owes the money paid it
        splitBetween: [tx.to], // The person who is owed gets 100% of the share
      });

      onSettle(); // Trigger the global refresh!
    } catch (err) {
      setActionError("Failed to record settlement.");
    }
  };

  if (loading) {
    return (
      <div className="font-space font-bold mt-8 animate-pulse">
        Calculating optimal settlements...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-acid border-2 border-ink p-4 rounded-xl mt-8 font-space font-bold">
        {error}
      </div>
    );
  }

  const displayedTransactions = showSimplified
    ? simplifiedTransactions
    : rawDebts;

  return (
    <div className="bg-paper border-2 border-ink rounded-[32px] p-8 shadow-brutal mt-8 relative">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-8 gap-4">
        <h2 className="font-dela text-4xl uppercase">Settle Up</h2>

        <div className="flex bg-white border-2 border-ink rounded-xl overflow-hidden shadow-brutal-sm font-space font-bold">
          <button
            onClick={() => setShowSimplified(false)}
            className={`px-4 py-2 transition-colors ${!showSimplified ? "bg-ink text-paper" : "hover:bg-acid"}`}
          >
            Raw Debts ({rawDebts.length})
          </button>
          <button
            onClick={() => setShowSimplified(true)}
            className={`px-4 py-2 transition-colors border-l-2 border-ink ${showSimplified ? "bg-ink text-paper" : "hover:bg-acid"}`}
          >
            Simplified ({simplifiedTransactions.length})
          </button>
        </div>
      </div>

      {actionError && (
        <div className="bg-acid text-ink border-2 border-ink p-4 rounded-xl font-space font-bold mb-8 shadow-brutal-sm">
          {actionError}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {displayedTransactions.length === 0 ? (
          <div className="border-2 border-ink border-dashed rounded-2xl p-8 text-center opacity-60 font-space font-bold text-lg">
            No one owes anything. Great job!
          </div>
        ) : (
          displayedTransactions.map((tx, index) => {
            const fromName = getMemberName(tx.from);
            const toName = getMemberName(tx.to);
            const verb = fromName === "You" ? "pay" : "pays";

            return (
              <div
                key={index}
                className="bg-white border-2 border-ink p-5 rounded-2xl shadow-brutal flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:-translate-y-1 transition-transform"
              >
                <div className="flex flex-col gap-1">
                  <div className="font-space font-bold text-lg">
                    <span className="underline decoration-2">{fromName}</span>{" "}
                    {verb}{" "}
                    <span className="underline decoration-2">{toName}</span>
                  </div>
                  <div className="font-dela text-3xl text-ink">
                    Rs. {Number(tx.amount).toFixed(2)}
                  </div>
                </div>

                {showSimplified && (
                  <button
                    onClick={() => handleMarkAsSettled(tx)}
                    className="font-space font-bold uppercase text-sm border-2 border-ink bg-acid px-6 py-3 rounded-xl hover:bg-ink hover:text-paper transition-colors shrink-0 shadow-brutal-sm"
                  >
                    Mark as Settled
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
