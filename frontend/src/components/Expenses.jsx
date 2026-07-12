import { useState, useEffect } from "react";
import { api } from "../api/axios";
import Button from "./Button";

export default function Expenses({ group, refreshKey, onAddExpense }) {
  const [expenses, setExpenses] = useState([]);
  const [actionError, setActionError] = useState("");
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    description: "",
    amount: "",
    paidBy: "",
    splitBetween: [],
  });

  // State for tracking which expense is being deleted
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  useEffect(() => {
    if (group?.id) fetchExpenses();
  }, [group?.id, refreshKey]);

  const fetchExpenses = async () => {
    try {
      const response = await api.get(`/api/groups/${group.id}/expenses`);
      setExpenses(response.data.expenses);
    } catch (err) {
      console.error("Failed to fetch expenses");
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setActionError("");
    try {
      await api.post(`/api/groups/${group.id}/expenses`, {
        description: expenseForm.description,
        amount: Number(expenseForm.amount),
        paidBy: Number(expenseForm.paidBy),
        splitBetween: expenseForm.splitBetween,
      });
      setShowExpenseForm(false);
      setExpenseForm({
        description: "",
        amount: "",
        paidBy: "",
        splitBetween: [],
      });
      fetchExpenses();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to add expense.");
    }
  };

  // --- DELETE LOGIC ---
  const confirmDeleteExpense = (expenseId) => {
    setExpenseToDelete(expenseId);
  };

  const executeDeleteExpense = async () => {
    if (!expenseToDelete) return;
    setActionError("");

    try {
      await api.delete(`/api/expenses/${expenseToDelete}`);
      setExpenseToDelete(null); // Close modal
      fetchExpenses(); // Refresh list
    } catch (err) {
      if (err.response?.status === 403) {
        setActionError(
          "Only the person who paid or the squad creator can delete this.",
        );
      } else {
        setActionError("Failed to delete expense.");
      }
      setExpenseToDelete(null); // Close modal on error too
    }
  };

  const toggleExpenseForm = () => {
    setShowExpenseForm(!showExpenseForm);
    if (!showExpenseForm && group?.members.length > 0) {
      setExpenseForm({
        description: "",
        amount: "",
        paidBy: group.members[0].id,
        splitBetween: group.members.map((m) => m.id),
      });
    }
  };

  const getMemberName = (userId) => {
    return group?.members.find((m) => m.id === userId)?.name || "Unknown";
  };

  return (
    <div className="bg-white border-2 border-ink rounded-[32px] p-8 shadow-brutal mt-8 relative">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-8 gap-4">
        <h2 className="font-dela text-4xl uppercase">Expenses</h2>
        <Button variant="primary" onClick={toggleExpenseForm}>
          {showExpenseForm ? "Cancel" : "+ Add Expense"}
        </Button>
      </div>

      {actionError && (
        <div className="bg-acid text-ink border-2 border-ink p-4 rounded-xl font-space font-bold mb-8 shadow-brutal-sm">
          {actionError}
        </div>
      )}

      {/* Expense Form */}
      {showExpenseForm && (
        <form
          onSubmit={handleAddExpense}
          className="bg-paper border-2 border-ink p-6 rounded-2xl shadow-brutal-sm mb-8 flex flex-col gap-5"
        >
          <input
            type="text"
            placeholder="What was it for? (e.g. Dinner, Uber)"
            required
            className="p-4 rounded-xl border-2 border-ink font-space font-bold focus:outline-none focus:shadow-brutal-sm"
            value={expenseForm.description}
            onChange={(e) =>
              setExpenseForm({ ...expenseForm, description: e.target.value })
            }
          />

          <input
            type="number"
            step="0.01"
            placeholder="Total Amount (Rs.)"
            required
            className="p-4 rounded-xl border-2 border-ink font-space font-bold focus:outline-none focus:shadow-brutal-sm"
            value={expenseForm.amount}
            onChange={(e) =>
              setExpenseForm({ ...expenseForm, amount: e.target.value })
            }
          />

          <div>
            <label className="font-dela uppercase text-sm mb-2 block">
              Who Paid?
            </label>
            <select
              className="w-full p-4 rounded-xl border-2 border-ink font-space font-bold bg-white focus:outline-none focus:shadow-brutal-sm"
              value={expenseForm.paidBy}
              onChange={(e) =>
                setExpenseForm({
                  ...expenseForm,
                  paidBy: Number(e.target.value),
                })
              }
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-dela uppercase text-sm mb-2 block">
              Split Between:
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {group.members.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-3 font-space font-bold bg-white p-3 rounded-xl border-2 border-ink cursor-pointer hover:bg-acid transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={expenseForm.splitBetween.includes(m.id)}
                    onChange={(e) => {
                      const newSplit = e.target.checked
                        ? [...expenseForm.splitBetween, m.id]
                        : expenseForm.splitBetween.filter((id) => id !== m.id);
                      setExpenseForm({
                        ...expenseForm,
                        splitBetween: newSplit,
                      });
                    }}
                    className="w-5 h-5 accent-ink"
                  />
                  <span className="truncate">{m.name}</span>
                </label>
              ))}
            </div>
          </div>

          <Button
            variant="primary"
            type="submit"
            className="mt-2 bg-ink text-paper"
          >
            Save Expense
          </Button>
        </form>
      )}

      {/* Expenses List */}
      <div className="flex flex-col gap-4">
        {expenses.length === 0 ? (
          <div className="border-2 border-ink border-dashed rounded-2xl p-8 text-center opacity-60 font-space font-bold text-lg">
            No expenses logged yet. Time to spend some money.
          </div>
        ) : (
          expenses.map((exp) => (
            <div
              key={exp.id}
              className="bg-acid border-2 border-ink p-5 rounded-2xl shadow-brutal flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:-translate-y-1 transition-transform"
            >
              <div className="w-full">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-dela text-2xl uppercase">
                    {exp.description}
                  </h3>
                  {/* Safely mapped to Number() */}
                  <p className="font-space font-bold text-2xl">
                    Rs. {Number(exp.amount).toFixed(2)}
                  </p>
                </div>
                <p className="font-space font-bold opacity-80 mb-3">
                  Paid by{" "}
                  <span className="underline decoration-2">
                    {getMemberName(exp.paidBy)}
                  </span>
                </p>

                <div className="flex flex-wrap gap-2">
                  {exp.splits.map((split) => (
                    <span
                      key={split.id}
                      className="bg-white border-2 border-ink px-3 py-1 rounded-lg font-space font-bold text-sm shadow-brutal-sm"
                    >
                      {/* Safely mapped to Number() */}
                      {getMemberName(split.userId)}: Rs.
                      {Number(split.amountOwed).toFixed(2)}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => confirmDeleteExpense(exp.id)}
                className="font-dela uppercase text-sm border-2 border-ink bg-white px-4 py-2 rounded-xl hover:bg-ink hover:text-paper transition-colors shrink-0"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      {/* CONFIRMATION MODAL */}
      {expenseToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-acid border-2 border-ink rounded-[32px] p-8 max-w-sm w-full shadow-brutal-lg relative text-center">
            <div className="w-16 h-16 bg-ink text-paper border-2 border-ink rounded-full flex items-center justify-center mx-auto mb-6 shadow-brutal rotate-[-12deg]">
              <span className="font-dela text-3xl">?</span>
            </div>

            <h2 className="font-dela text-3xl uppercase mb-4">Are you sure?</h2>

            <p className="font-space font-bold mb-8">
              This will permanently delete this expense and remove it from
              everyone's balances.
            </p>

            <div className="flex gap-4">
              <Button
                variant="secondary"
                onClick={() => setExpenseToDelete(null)}
                className="w-full"
              >
                Cancel
              </Button>
              <button
                onClick={executeDeleteExpense}
                className="w-full bg-ink text-paper font-dela uppercase border-2 border-ink rounded-xl hover:text-red-400 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
