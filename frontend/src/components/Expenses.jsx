import { useState, useEffect, useContext } from "react";
import { api } from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Button from "./Button";

export default function Expenses({ group, refreshKey, onAddExpense }) {
  const { user } = useContext(AuthContext);

  // --- STATE ---
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // FIX: Added UI state to toggle the form
  const [showForm, setShowForm] = useState(false);

  // Form State
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");

  // New 4-Way Split Engine State
  const [splitType, setSplitType] = useState("equal");
  const [equalSplits, setEqualSplits] = useState([]);
  const [exactSplits, setExactSplits] = useState({});
  const [percentSplits, setPercentSplits] = useState({});
  const [shareSplits, setShareSplits] = useState({});

  // --- INITIALIZATION ---
  useEffect(() => {
    if (group?.id) {
      fetchExpenses();
      setPaidBy(user?.id || group.members[0]?.id);
      setEqualSplits(group.members.map((m) => m.id));
    }
  }, [group?.id, refreshKey]);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/groups/${group.id}/expenses`);
      setExpenses(response.data.expenses);
    } catch (err) {
      setError("Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  };

  // --- HANDLERS ---
  const toggleEqualSplit = (memberId) => {
    setEqualSplits((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  const updateSplitValue = (type, memberId, value) => {
    if (type === "exact")
      setExactSplits((prev) => ({ ...prev, [memberId]: value }));
    if (type === "percentage")
      setPercentSplits((prev) => ({ ...prev, [memberId]: value }));
    if (type === "shares")
      setShareSplits((prev) => ({ ...prev, [memberId]: value }));
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setActionError("");

    if (!amount || amount <= 0) return setActionError("Enter a valid amount.");

    let finalSplitData;

    // --- FRONTEND VALIDATION & FORMATTING ---
    if (splitType === "equal") {
      if (equalSplits.length === 0)
        return setActionError("Select at least one person.");
      finalSplitData = equalSplits;
    } else if (splitType === "exact") {
      const entries = Object.keys(exactSplits)
        .filter((id) => exactSplits[id] && exactSplits[id] !== "0")
        .map((id) => ({ userId: Number(id), value: Number(exactSplits[id]) }));

      if (entries.length === 0)
        return setActionError("Enter at least one exact amount.");
      const total = entries.reduce((sum, entry) => sum + entry.value, 0);
      if (Math.abs(total - Number(amount)) > 0.01) {
        return setActionError(
          `Amounts must equal Rs. ${amount}. Currently at Rs. ${total.toFixed(2)}`,
        );
      }
      finalSplitData = entries;
    } else if (splitType === "percentage") {
      const entries = Object.keys(percentSplits)
        .filter((id) => percentSplits[id] && percentSplits[id] !== "0")
        .map((id) => ({
          userId: Number(id),
          value: Number(percentSplits[id]),
        }));

      if (entries.length === 0)
        return setActionError("Enter at least one percentage.");
      const total = entries.reduce((sum, entry) => sum + entry.value, 0);
      if (Math.abs(total - 100) > 0.01) {
        return setActionError(
          `Percentages must equal 100%. Currently at ${total.toFixed(2)}%`,
        );
      }
      finalSplitData = entries;
    } else if (splitType === "shares") {
      const entries = Object.keys(shareSplits)
        .filter((id) => shareSplits[id] && shareSplits[id] !== "0")
        .map((id) => ({ userId: Number(id), value: Number(shareSplits[id]) }));

      if (entries.length === 0)
        return setActionError("Enter at least one share.");
      finalSplitData = entries;
    }

    // --- API CALL ---
    try {
      await api.post(`/api/groups/${group.id}/expenses`, {
        description,
        amount: Number(amount),
        paidBy: Number(paidBy),
        splitType: splitType,
        splitData: finalSplitData,
      });

      // Reset form and close it on success
      setDescription("");
      setAmount("");
      setExactSplits({});
      setPercentSplits({});
      setShareSplits({});
      setShowForm(false); // FIX: Close the form

      if (onAddExpense) onAddExpense();
      fetchExpenses();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to add expense.");
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (
      !window.confirm(
        "Delete this expense? This will remove all related debts.",
      )
    )
      return;
    try {
      await api.delete(`/api/expenses/${expenseId}`);
      if (onAddExpense) onAddExpense();
      fetchExpenses();
    } catch (err) {
      alert("Failed to delete expense.");
    }
  };

  const getMemberName = (userId) => {
    if (userId === user?.id) return "You";
    return group?.members.find((m) => m.id === userId)?.name || "Unknown";
  };

  const getInitials = (name) => name.charAt(0).toUpperCase();

  if (loading)
    return (
      <div className="font-dela uppercase text-xl animate-pulse">
        Loading expenses...
      </div>
    );

  return (
    <div className="flex flex-col gap-6 h-full max-h-full overflow-hidden">
      <h2 className="font-dela text-3xl uppercase shrink-0">Expenses</h2>

      {/* FIX: Toggleable Form UI */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="w-full font-space font-bold uppercase text-lg border-2 border-ink bg-acid py-4 rounded-2xl hover:-translate-y-1 transition-transform shadow-brutal-sm shrink-0"
        >
          + Add New Expense
        </button>
      ) : (
        <form
          onSubmit={handleAddExpense}
          className="bg-acid border-2 border-ink p-6 rounded-2xl shadow-brutal-sm flex flex-col gap-4 shrink-0 overflow-y-auto max-h-[60vh]"
        >
          {actionError && (
            <div className="bg-white text-red-600 border-2 border-red-600 p-3 rounded-lg font-space font-bold text-sm">
              {actionError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="What was it for? (e.g. Dinner)"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="p-3 rounded-xl border-2 border-ink font-space font-bold focus:outline-none"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Amount (Rs.)"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="p-3 rounded-xl border-2 border-ink font-space font-bold focus:outline-none"
            />
          </div>

          <div>
            <label className="font-dela uppercase text-sm mb-2 block">
              Who Paid?
            </label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="w-full p-3 rounded-xl border-2 border-ink font-space font-bold bg-white focus:outline-none"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id === user?.id ? "You" : m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-dela uppercase text-sm mb-2 block">
              How to split?
            </label>
            <div className="flex bg-white border-2 border-ink rounded-lg overflow-hidden font-space font-bold text-xs sm:text-sm mb-4">
              {["equal", "exact", "percentage", "shares"].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSplitType(type)}
                  className={`flex-1 py-2 text-center transition-colors border-r-2 border-ink last:border-r-0 capitalize ${splitType === type ? "bg-ink text-paper" : "hover:bg-paper"}`}
                >
                  {type === "exact" ? "Rs" : type === "percentage" ? "%" : type}
                </button>
              ))}
            </div>

            <div className="bg-white border-2 border-ink rounded-xl p-4 max-h-48 overflow-y-auto">
              {group.members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between mb-3 last:mb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-yellow-300 border-2 border-ink flex items-center justify-center font-dela text-sm">
                      {getInitials(m.name)}
                    </div>
                    <span className="font-space font-bold truncate max-w-[100px] sm:max-w-none">
                      {m.id === user?.id ? "You" : m.name}
                    </span>
                  </div>

                  {splitType === "equal" && (
                    <input
                      type="checkbox"
                      className="w-5 h-5 accent-ink cursor-pointer"
                      checked={equalSplits.includes(m.id)}
                      onChange={() => toggleEqualSplit(m.id)}
                    />
                  )}

                  {splitType === "exact" && (
                    <div className="flex items-center gap-2">
                      <span className="font-space font-bold text-sm opacity-60">
                        Rs.
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={exactSplits[m.id] || ""}
                        onChange={(e) =>
                          updateSplitValue("exact", m.id, e.target.value)
                        }
                        className="w-20 sm:w-24 p-2 rounded-lg border-2 border-ink font-space font-bold focus:outline-none text-right"
                      />
                    </div>
                  )}

                  {splitType === "percentage" && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.1"
                        placeholder="0"
                        value={percentSplits[m.id] || ""}
                        onChange={(e) =>
                          updateSplitValue("percentage", m.id, e.target.value)
                        }
                        className="w-16 sm:w-20 p-2 rounded-lg border-2 border-ink font-space font-bold focus:outline-none text-right"
                      />
                      <span className="font-space font-bold text-sm opacity-60">
                        %
                      </span>
                    </div>
                  )}

                  {splitType === "shares" && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="1"
                        placeholder="0"
                        value={shareSplits[m.id] || ""}
                        onChange={(e) =>
                          updateSplitValue("shares", m.id, e.target.value)
                        }
                        className="w-16 sm:w-20 p-2 rounded-lg border-2 border-ink font-space font-bold focus:outline-none text-right"
                      />
                      <span className="font-space font-bold text-sm opacity-60">
                        parts
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4 mt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="w-full font-space font-bold uppercase text-xs border-2 border-ink bg-white py-3 rounded-xl hover:bg-gray-100 transition-colors shadow-brutal-sm"
            >
              Cancel
            </button>
            <Button variant="primary" type="submit" className="w-full">
              Save Expense
            </Button>
          </div>
        </form>
      )}

      {/* --- EXPENSES LIST --- */}
      <div className="flex flex-col flex-1 overflow-hidden min-h-0">
        <h3 className="font-dela text-xl uppercase mb-4 shrink-0">
          Past Expenses
        </h3>
        <div className="overflow-y-auto pr-2 flex flex-col gap-4 pb-4">
          {expenses.length === 0 ? (
            <div className="border-2 border-ink border-dashed rounded-xl p-6 text-center opacity-60 font-space font-bold">
              No expenses yet. Time to spend some money!
            </div>
          ) : (
            expenses.map((exp) => (
              <div
                key={exp.id}
                className="bg-white border-2 border-ink p-4 rounded-xl flex justify-between items-center shadow-brutal-sm"
              >
                <div>
                  <div className="font-space font-bold text-lg">
                    {exp.description}
                  </div>
                  <div className="font-space text-sm opacity-70">
                    Paid by{" "}
                    <span className="underline decoration-2">
                      {getMemberName(exp.paidBy)}
                    </span>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <div className="font-dela text-xl text-ink">
                    Rs. {Number(exp.amount).toFixed(2)}
                  </div>
                  <button
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="text-xs font-space font-bold uppercase underline hover:text-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
