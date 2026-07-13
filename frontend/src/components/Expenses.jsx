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

  useEffect(() => {
    if (group?.id) fetchExpenses();
  }, [group?.id, refreshKey]);

  const fetchExpenses = async () => {
    try {
      const response = await api.get(`/api/groups/${group.id}/expenses`);
      // Optional safety filter: Make absolutely sure no old "Settled Up" hack expenses show up here
      const purelyExpenses = response.data.expenses.filter(
        (e) => e.description !== "Payment (Settled Up)",
      );
      setExpenses(purelyExpenses);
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

      if (onAddExpense) onAddExpense(); // Trigger global refresh!
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to add expense.");
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this expense? This will remove all related debts.",
      )
    )
      return;
    setActionError("");
    try {
      await api.delete(`/api/expenses/${expenseId}`);
      fetchExpenses();
      if (onAddExpense) onAddExpense();
    } catch (err) {
      setActionError("Failed to delete expense.");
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
    <div className="mt-4">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <h2 className="font-dela text-3xl uppercase">Expenses</h2>
        <Button variant="primary" onClick={toggleExpenseForm}>
          {showExpenseForm ? "Cancel" : "+ Add Expense"}
        </Button>
      </div>

      {actionError && (
        <div className="bg-acid text-ink border-2 border-ink p-4 rounded-xl font-space font-bold mb-6 shadow-brutal-sm">
          {actionError}
        </div>
      )}

      {/* Expense Form */}
      {showExpenseForm && (
        <form
          onSubmit={handleAddExpense}
          className="bg-acid border-2 border-ink p-6 rounded-2xl shadow-brutal-sm mb-8 flex flex-col gap-4"
        >
          <input
            type="text"
            placeholder="What was it for? (e.g. Dinner, Uber)"
            required
            className="p-3 rounded-xl border-2 border-ink font-space font-bold focus:outline-none"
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
            className="p-3 rounded-xl border-2 border-ink font-space font-bold focus:outline-none"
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
              className="w-full p-3 rounded-xl border-2 border-ink font-space font-bold bg-white focus:outline-none"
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
                  className="flex items-center gap-3 font-space font-bold bg-white p-3 rounded-xl border-2 border-ink cursor-pointer hover:bg-paper"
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
      <div className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2 pb-4">
        {expenses.length === 0 ? (
          <div className="border-2 border-ink border-dashed rounded-2xl p-8 text-center opacity-60 font-space font-bold text-lg">
            No expenses logged yet.
          </div>
        ) : (
          expenses.map((exp) => (
            <div
              key={exp.id}
              className="bg-white border-2 border-ink p-5 rounded-2xl shadow-brutal-sm flex flex-col justify-between gap-4"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-dela text-xl uppercase mb-1">
                    {exp.description}
                  </h3>
                  <p className="font-space font-bold opacity-80 text-sm">
                    Paid by{" "}
                    <span className="underline decoration-2">
                      {getMemberName(exp.paidBy)}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-space font-bold text-xl">
                    Rs. {Number(exp.amount).toFixed(2)}
                  </p>
                  <button
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="font-space font-bold text-xs uppercase text-red-500 hover:underline mt-1"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t-2 border-ink border-dashed">
                {exp.splits.map((split) => (
                  <span
                    key={split.id}
                    className="bg-paper border border-ink px-2 py-1 rounded text-xs font-space font-bold"
                  >
                    {getMemberName(split.userId)}: Rs.{" "}
                    {Number(split.amountOwed).toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
