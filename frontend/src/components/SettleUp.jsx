import { useState, useEffect, useContext } from "react";
import { api } from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Button from "./Button";

export default function SettleUp({ group, refreshKey, onSettle }) {
  const { user } = useContext(AuthContext);

  const [simplifiedTransactions, setSimplifiedTransactions] = useState([]);
  const [rawDebts, setRawDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [showSimplified, setShowSimplified] = useState(true);
  const [settleForm, setSettleForm] = useState(null);
  const [viewAllModal, setViewAllModal] = useState(false);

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

  const openSettleModal = (tx = null) => {
    setActionError("");
    if (tx) {
      setSettleForm({ paidBy: tx.from, paidTo: tx.to, amount: tx.amount });
    } else {
      const otherMemberId =
        group?.members.find((m) => m.id !== user.id)?.id ||
        group?.members[0]?.id;
      setSettleForm({
        paidBy: user?.id || "",
        paidTo: otherMemberId || "",
        amount: "",
      });
    }
  };

  const submitSettlement = async (e) => {
    e.preventDefault();
    setActionError("");
    if (settleForm.paidBy === settleForm.paidTo) {
      setActionError("You cannot pay yourself!");
      return;
    }
    try {
      await api.post(`/api/groups/${group.id}/settlements`, {
        paidBy: Number(settleForm.paidBy),
        paidTo: Number(settleForm.paidTo),
        amount: Number(settleForm.amount),
      });
      setSettleForm(null);
      setViewAllModal(false);
      if (onSettle) onSettle();
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to record settlement.",
      );
    }
  };

  if (loading)
    return (
      <div className="font-space font-bold mt-8 animate-pulse">
        Calculating settlements...
      </div>
    );
  if (error)
    return (
      <div className="bg-acid border-2 border-ink p-4 rounded-xl mt-8 font-space font-bold">
        {error}
      </div>
    );

  const displayedTransactions = showSimplified
    ? simplifiedTransactions
    : rawDebts;

  // LIMIT TO 2 ITEMS FOR THE DASHBOARD
  const previewTransactions = displayedTransactions.slice(0, 2);
  const hasMore = displayedTransactions.length > 2;

  const renderTransactionCard = (tx, index) => {
    const fromName = getMemberName(tx.from);
    const toName = getMemberName(tx.to);
    const verb = fromName === "You" ? "pay" : "pays";

    return (
      <div
        key={index}
        className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm flex flex-col gap-3 hover:-translate-y-1 transition-transform"
      >
        <div className="flex flex-col gap-1">
          <div className="font-space font-bold text-sm sm:text-base leading-tight">
            <span className="underline decoration-2">{fromName}</span> {verb}{" "}
            <span className="underline decoration-2">{toName}</span>
          </div>
          <div className="font-dela text-2xl text-ink">
            Rs. {Number(tx.amount).toFixed(2)}
          </div>
        </div>
        {/* FIX: Removed showSimplified check. Button always shows now! */}
        <button
          onClick={() => openSettleModal(tx)}
          className="w-full font-space font-bold uppercase text-xs border-2 border-ink bg-acid py-2 rounded-lg hover:bg-ink hover:text-paper transition-colors shadow-brutal-sm"
        >
          Mark as Settled
        </button>
      </div>
    );
  };

  return (
    <div className="bg-paper border-2 border-ink rounded-[24px] p-6 shadow-brutal relative h-fit flex flex-col">
      <div className="flex flex-col mb-6 gap-4">
        <h2 className="font-dela text-3xl uppercase">Settle Up</h2>

        <div className="flex bg-white border-2 border-ink rounded-lg overflow-hidden shadow-brutal-sm font-space font-bold text-xs sm:text-sm">
          <button
            onClick={() => setShowSimplified(false)}
            className={`flex-1 py-2 text-center transition-colors ${!showSimplified ? "bg-ink text-paper" : "hover:bg-acid"}`}
          >
            Raw ({rawDebts.length})
          </button>
          <button
            onClick={() => setShowSimplified(true)}
            className={`flex-1 py-2 text-center transition-colors border-l-2 border-ink ${showSimplified ? "bg-ink text-paper" : "hover:bg-acid"}`}
          >
            Simplified ({simplifiedTransactions.length})
          </button>
        </div>

        <button
          onClick={() => openSettleModal()}
          className="font-space font-bold underline hover:text-acid text-left text-sm w-fit"
        >
          + Record manual payment
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {displayedTransactions.length === 0 ? (
          <div className="border-2 border-ink border-dashed rounded-xl p-6 text-center opacity-60 font-space font-bold text-sm">
            No one owes anything. Great job!
          </div>
        ) : (
          previewTransactions.map((tx, index) =>
            renderTransactionCard(tx, index),
          )
        )}
      </div>

      {hasMore && (
        <button
          onClick={() => setViewAllModal(true)}
          className="w-full mt-4 font-space font-bold uppercase text-sm border-2 border-ink bg-white py-3 rounded-xl hover:bg-ink hover:text-white transition-colors shadow-brutal-sm"
        >
          View All ({displayedTransactions.length})
        </button>
      )}

      {/* --- VIEW ALL MODAL --- */}
      {viewAllModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-6 pt-16 max-w-md w-full shadow-brutal-lg relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setViewAllModal(false)}
              className="absolute top-4 right-4 bg-white border-2 border-ink rounded-full w-10 h-10 flex items-center justify-center font-dela text-xl hover:bg-red-400 hover:text-white transition-colors z-10"
            >
              X
            </button>
            <h2 className="font-dela text-2xl uppercase mb-4">
              All Settlements
            </h2>
            <div className="flex flex-col gap-4 overflow-y-auto pr-2 pb-4">
              {displayedTransactions.map((tx, index) =>
                renderTransactionCard(tx, index),
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- SETTLEMENT FORM MODAL --- */}
      {settleForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-6 pt-16 max-w-md w-full shadow-brutal-lg relative">
            <button
              onClick={() => setSettleForm(null)}
              className="absolute top-4 right-4 bg-white border-2 border-ink rounded-full w-10 h-10 flex items-center justify-center font-dela text-xl hover:bg-red-400 hover:text-white transition-colors z-10"
            >
              X
            </button>
            <h2 className="font-dela text-3xl uppercase mb-6">
              Record Payment
            </h2>
            {actionError && (
              <div className="bg-acid text-ink border-2 border-ink p-3 rounded-lg font-space font-bold mb-4">
                {actionError}
              </div>
            )}

            <form onSubmit={submitSettlement} className="flex flex-col gap-4">
              <div>
                <label className="font-dela uppercase text-sm mb-2 block">
                  Who Paid?
                </label>
                <select
                  className="w-full p-3 rounded-xl border-2 border-ink font-space font-bold bg-white focus:outline-none"
                  value={settleForm.paidBy}
                  onChange={(e) =>
                    setSettleForm({
                      ...settleForm,
                      paidBy: Number(e.target.value),
                    })
                  }
                >
                  {group.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name === user?.name ? "You" : m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-dela uppercase text-sm mb-2 block">
                  To Whom?
                </label>
                <select
                  className="w-full p-3 rounded-xl border-2 border-ink font-space font-bold bg-white focus:outline-none"
                  value={settleForm.paidTo}
                  onChange={(e) =>
                    setSettleForm({
                      ...settleForm,
                      paidTo: Number(e.target.value),
                    })
                  }
                >
                  {group.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name === user?.name ? "You" : m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-dela uppercase text-sm mb-2 block">
                  Amount (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="w-full p-3 rounded-xl border-2 border-ink font-space font-bold focus:outline-none"
                  value={settleForm.amount}
                  onChange={(e) =>
                    setSettleForm({ ...settleForm, amount: e.target.value })
                  }
                />
              </div>
              <Button variant="primary" type="submit" className="mt-4 w-full">
                Confirm Payment
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
