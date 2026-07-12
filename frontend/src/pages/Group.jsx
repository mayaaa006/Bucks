import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api/axios";
import Button from "../components/Button";
import Expenses from "../components/Expenses";
import Balances from "../components/Balances";
import SettleUp from "../components/SettleUp";

export default function Group() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // NEW: The Sync Engine. When this changes, all components refresh!
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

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
    <div className="min-h-screen p-4 max-w-5xl mx-auto">
      <button
        onClick={() => navigate("/dashboard")}
        className="mb-6 font-space font-bold uppercase hover:text-acid transition-colors"
      >
        ← Back to Squads
      </button>

      {/* GROUP HEADER */}
      <div className="bg-paper border-2 border-ink rounded-[32px] p-8 shadow-brutal">
        <h1 className="font-dela text-5xl uppercase mb-2">{group.name}</h1>
        <p className="font-space font-bold text-lg opacity-60">
          Invite Code:{" "}
          <span className="text-ink bg-acid px-3 py-1 rounded ml-2 border-2 border-ink shadow-brutal-sm">
            {group.inviteCode}
          </span>
        </p>

        <h2 className="font-dela text-2xl uppercase mt-8 mb-4">Members</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {group.members.map((member) => (
            <div
              key={member.id}
              className="border-2 border-ink p-3 rounded-lg bg-white shadow-brutal-sm font-space font-bold truncate"
            >
              {member.name}
            </div>
          ))}
        </div>
      </div>

      {/* Plug in the Modular Components with the Sync Engine */}
      <Balances group={group} refreshKey={refreshKey} />
      <SettleUp
        group={group}
        refreshKey={refreshKey}
        onSettle={triggerRefresh}
      />
      <Expenses
        group={group}
        refreshKey={refreshKey}
        onAddExpense={triggerRefresh}
      />
    </div>
  );
}
