import { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api/axios";
import Button from "../components/Button";
import Balances from "../components/Balances";
import SettleUp from "../components/SettleUp";
import Expenses from "../components/Expenses";
import { AuthContext } from "../context/AuthContext";
// Removed SettlementHistory since we are building the Unified Feed directly in here!

export default function Group() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leaveError, setLeaveError] = useState("");

  // Modals & Refresh Engine
  const [expensesModal, setExpensesModal] = useState(false);
  const [historyModal, setHistoryModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

  // NEW: Unified Feed State
  const [feed, setFeed] = useState([]);

  // Fetch Group Data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const groupRes = await api.get(`/api/groups/${id}`);
        setGroup(groupRes.data);
      } catch (err) {
        setError("Failed to load squad data.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  // NEW: Fetch Activity Feed Data (Triggered when modal opens or refresh happens)
  useEffect(() => {
    if (historyModal && group?.id) {
      fetchActivityFeed();
    }
  }, [historyModal, refreshKey, group?.id]);

  const fetchActivityFeed = async () => {
    try {
      const res = await api.get(`/api/groups/${group.id}/activity`);
      setFeed(res.data.feed);
    } catch (err) {
      console.error(err);
      alert("API Error: Check your console or network tab!"); // Add this alert!
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm("Are you sure you want to leave this squad?")) return;

    setLeaveError("");
    try {
      await api.delete(`/api/groups/${group.id}/leave`);
      navigate("/dashboard");
    } catch (err) {
      setLeaveError(
        err.response?.data?.message || "Failed to leave the group.",
      );
    }
  };
  const handleDeleteGroup = async () => {
    if (
      !window.confirm(
        "WARNING: This will permanently delete the squad and all history. Are you sure?",
      )
    )
      return;

    setLeaveError("");
    try {
      await api.delete(`/api/groups/${group.id}`);
      navigate("/dashboard");
    } catch (err) {
      setLeaveError(
        err.response?.data?.message || "Failed to delete the group.",
      );
    }
  };
  // NEW: Delete Handlers for the Feed
  const handleDeleteSettlement = async (settlementId) => {
    if (!window.confirm("Delete this payment record?")) return;
    try {
      await api.delete(`/api/settlements/${settlementId}`);
      fetchActivityFeed();
      triggerRefresh();
    } catch (err) {
      alert("Failed to delete settlement.");
    }
  };

  const handleDeleteExpenseFeed = async (expenseId) => {
    if (
      !window.confirm(
        "Delete this expense? This will remove all related debts.",
      )
    )
      return;
    try {
      await api.delete(`/api/expenses/${expenseId}`);
      fetchActivityFeed();
      triggerRefresh();
    } catch (err) {
      alert("Failed to delete expense.");
    }
  };
  const getMemberName = (userId) => {
    if (userId === user?.id) return "You";
    const member = group?.members.find((m) => m.id === userId);
    return member ? member.name : "Unknown";
  };
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center font-dela text-3xl uppercase">
        Loading Squad...
      </div>
    );

  if (error || !group)
    return (
      <div className="min-h-screen p-8 text-center">
        <h1 className="font-dela text-3xl mb-4">
          {error || "Group not found"}
        </h1>
        <Button variant="primary" onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>
    );

  return (
    <div className="min-h-screen p-4 max-w-7xl mx-auto">
      <button
        onClick={() => navigate("/dashboard")}
        className="mb-6 font-space font-bold uppercase hover:text-acid transition-colors"
      >
        ← Back to Squads
      </button>

      {/* MASTER DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT COLUMN: Info & Settle Up */}
        <div className="lg:col-span-1 flex flex-col gap-8">
          {/* GROUP INFO CARD */}
          <div className="bg-paper border-2 border-ink rounded-[24px] p-6 shadow-brutal flex flex-col">
            <h1
              className="font-dela text-3xl uppercase mb-3 truncate"
              title={group.name}
            >
              {group.name}
            </h1>
            <div className="font-space font-bold text-sm opacity-80 mb-6 flex items-center justify-between gap-4">
              <span className="truncate">Invite Code:</span>
              <span className="text-ink bg-acid px-3 py-1 rounded border-2 border-ink shrink-0">
                {group.inviteCode}
              </span>
            </div>

            <div className="bg-white border-2 border-ink rounded-xl p-4 shadow-brutal-sm mb-4">
              <p className="font-dela text-sm opacity-60 uppercase mb-3">
                Members ({group.members.length})
              </p>

              <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto pr-2">
                {group.members.map((m) => (
                  <span
                    key={m.id}
                    title={m.name}
                    className="text-sm font-space font-bold bg-paper border border-ink px-2 py-1 rounded truncate max-w-[120px]"
                  >
                    {m.name}
                  </span>
                ))}
              </div>
            </div>

            {leaveError && (
              <div className="bg-acid text-ink border-2 border-ink p-3 rounded-lg font-space font-bold text-sm mb-4">
                {leaveError}
              </div>
            )}

            {/* BUTTON LOGIC: Creator sees both Delete and Leave. Members just see Leave. */}
            <div className="mt-auto flex flex-col gap-3">
              {/* UPDATE THIS LINE TO BE ULTRA-STRICT */}
              {group?.createdBy &&
                user?.id &&
                Number(group.createdBy) === Number(user.id) && (
                  <button
                    onClick={handleDeleteGroup}
                    className="w-full font-space font-bold uppercase text-xs border-2 border-red-500 bg-red-50 text-red-600 py-3 rounded-xl hover:bg-red-500 hover:text-white transition-colors shadow-brutal-sm"
                  >
                    Delete Squad
                  </button>
                )}

              <button
                onClick={handleLeaveGroup}
                className="w-full font-space font-bold uppercase text-xs border-2 border-ink bg-white py-3 rounded-xl hover:bg-ink hover:text-white transition-colors shadow-brutal-sm"
              >
                Leave Squad
              </button>
            </div>
          </div>

          <SettleUp
            group={group}
            refreshKey={refreshKey}
            onSettle={triggerRefresh}
          />
        </div>

        {/* RIGHT COLUMN: Balances & Actions */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          <Balances group={group} refreshKey={refreshKey} />

          {/* ACTION BUTTONS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <button
              onClick={() => setExpensesModal(true)}
              className="bg-acid border-2 border-ink rounded-[24px] p-8 shadow-brutal hover:-translate-y-1 transition-transform flex flex-col items-center justify-center text-center group"
            >
              <span className="font-dela text-3xl uppercase mb-2 group-hover:text-ink">
                Expenses
              </span>
              <span className="font-space font-bold opacity-70">
                Add or view all expenses
              </span>
            </button>

            <button
              onClick={() => setHistoryModal(true)}
              className="bg-[#b4d4ff] border-2 border-ink rounded-[24px] p-8 shadow-brutal hover:-translate-y-1 transition-transform flex flex-col items-center justify-center text-center group"
            >
              <span className="font-dela text-3xl uppercase mb-2 group-hover:text-ink">
                Activity
              </span>
              <span className="font-space font-bold opacity-70">
                View all expenses & payments
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* --- EXPENSES MODAL --- */}
      {expensesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-6 pt-16 max-w-2xl w-full shadow-brutal-lg relative max-h-[90vh] overflow-hidden flex flex-col">
            <button
              onClick={() => setExpensesModal(false)}
              className="absolute top-4 right-4 bg-white border-2 border-ink rounded-full w-10 h-10 flex items-center justify-center font-dela text-xl hover:bg-red-400 hover:text-white transition-colors z-10"
            >
              X
            </button>
            <Expenses
              group={group}
              refreshKey={refreshKey}
              onAddExpense={triggerRefresh}
            />
          </div>
        </div>
      )}

      {/* --- UNIFIED ACTIVITY FEED MODAL --- */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-6 pt-16 max-w-xl w-full shadow-brutal-lg relative max-h-[90vh] overflow-hidden flex flex-col">
            <button
              onClick={() => setHistoryModal(false)}
              className="absolute top-4 right-4 bg-white border-2 border-ink rounded-full w-10 h-10 flex items-center justify-center font-dela text-xl hover:bg-red-400 hover:text-white transition-colors z-10"
            >
              X
            </button>
            <h2 className="font-dela text-3xl uppercase mb-6">
              Squad Activity
            </h2>

            <div className="overflow-y-auto pr-2 pb-4 flex flex-col gap-4">
              {feed.length === 0 ? (
                <p className="font-space font-bold opacity-60 text-center py-8 border-2 border-ink border-dashed rounded-xl">
                  No activity yet. It's quiet...
                </p>
              ) : (
                feed.map((item) => {
                  const isExpense = item.type === "expense";
                  const actorName = getMemberName(item.actorId);

                  return (
                    <div
                      key={`${item.type}-${item.id}`}
                      className={`border-2 border-ink p-4 rounded-xl shadow-brutal-sm flex justify-between items-center ${isExpense ? "bg-white" : "bg-acid"}`}
                    >
                      <div>
                        <p className="font-space font-bold text-sm sm:text-base leading-tight">
                          {isExpense ? (
                            <>
                              <span className="underline decoration-2">
                                {actorName}
                              </span>{" "}
                              added "{item.description}"
                            </>
                          ) : (
                            <>
                              <span className="underline decoration-2">
                                {actorName}
                              </span>{" "}
                              paid{" "}
                              <span className="underline decoration-2">
                                {getMemberName(item.recipientId)}
                              </span>
                            </>
                          )}
                        </p>
                        <p className="font-dela text-xl text-ink mt-1">
                          Rs. {Number(item.amount).toFixed(2)}
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          isExpense
                            ? handleDeleteExpenseFeed(item.id)
                            : handleDeleteSettlement(item.id)
                        }
                        className="text-xs font-space font-bold uppercase underline hover:text-red-500 ml-4 shrink-0"
                      >
                        Delete
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
