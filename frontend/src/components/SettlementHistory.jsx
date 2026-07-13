import { useState, useEffect, useContext } from "react";
import { api } from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function SettlementHistory({ group, refreshKey }) {
  const { user } = useContext(AuthContext);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (group?.id) fetchSettlements();
  }, [group?.id, refreshKey]);

  const fetchSettlements = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/groups/${group.id}/settlements`);
      setSettlements(res.data.settlement);
    } catch (err) {
      console.error("Failed to load settlements", err);
    } finally {
      setLoading(false);
    }
  };

  const getMemberName = (userId) => {
    const name = group?.members.find((m) => m.id === userId)?.name || "Unknown";
    return name === user?.name ? "You" : name;
  };

  if (loading)
    return (
      <div className="animate-pulse font-space font-bold">
        Loading history...
      </div>
    );

  return (
    <div className="flex flex-col gap-4 mt-4">
      {settlements.length === 0 ? (
        <div className="border-2 border-ink border-dashed rounded-2xl p-8 text-center opacity-60 font-space font-bold text-lg">
          No settlements recorded yet.
        </div>
      ) : (
        settlements.map((s) => (
          <div
            key={s.id}
            className="bg-acid border-2 border-ink p-5 rounded-2xl shadow-brutal-sm flex justify-between items-center"
          >
            <div>
              <p className="font-space font-bold text-lg">
                <span className="underline decoration-2">
                  {getMemberName(s.paidBy)}
                </span>{" "}
                paid{" "}
                <span className="underline decoration-2">
                  {getMemberName(s.paidTo)}
                </span>
              </p>
              <p className="font-space text-sm opacity-60 mt-1">
                {new Date(s.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="font-dela text-2xl text-green-700">
              Rs. {Number(s.amount).toFixed(2)}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
