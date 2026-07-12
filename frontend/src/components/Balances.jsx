import { useState, useEffect, useContext } from "react";
import { api } from "../api/axios";
import { AuthContext } from "../context/AuthContext"; // NEW: To get "You"

export default function Balances({ group, refreshKey }) {
  const { user } = useContext(AuthContext); // NEW: Grab the logged-in user
  const [netBalances, setNetBalances] = useState([]);
  const [pairwiseDebts, setPairwiseDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (group?.id) fetchBalances();
  }, [group?.id, refreshKey]);

  const fetchBalances = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/groups/${group.id}/balances`);
      setNetBalances(response.data.netBalances);
      setPairwiseDebts(response.data.pairwiseDebts);
    } catch (err) {
      setError("Failed to load balances. Have you added expenses yet?");
    } finally {
      setLoading(false);
    }
  };

  // NEW: Dynamically replace the user's name with "You"
  const getMemberName = (userId) => {
    const name = group?.members.find((m) => m.id === userId)?.name || "Unknown";
    return name === user?.name ? "You" : name;
  };

  if (loading) {
    return (
      <div className="font-space font-bold mt-8 animate-pulse">
        Calculating balances...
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

  // NEW: Calculate the highest balance to scale the visual bars (fallback to 1 to avoid dividing by 0)
  const maxBalance = Math.max(
    ...netBalances.map((b) => Math.abs(b.balance)),
    1,
  );

  return (
    <div className="bg-paper border-2 border-ink rounded-[32px] p-8 shadow-brutal mt-8">
      <h2 className="font-dela text-4xl uppercase mb-8">Group Balances</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* SECTION 1: Net Balances (Overall Standing with Visual Bars) */}
        <div>
          <h3 className="font-dela text-2xl uppercase mb-4 opacity-60">
            Overall Standing
          </h3>
          <div className="flex flex-col gap-4">
            {netBalances.length === 0 ? (
              <p className="font-space font-bold opacity-60">
                Everyone is settled up.
              </p>
            ) : (
              netBalances.map((item) => {
                const name = getMemberName(item.userId);
                const balance = Number(item.balance);

                // Calculate percentage for the bar width
                const barWidth = `${(Math.abs(balance) / maxBalance) * 100}%`;

                if (balance > 0) {
                  return (
                    <div
                      key={item.userId}
                      className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm"
                    >
                      <div className="flex justify-between items-center mb-2 text-green-700">
                        <span className="font-space font-bold">
                          {name} {name === "You" ? "get" : "gets"} back
                        </span>
                        <span className="font-dela text-lg">
                          Rs. {balance.toFixed(2)}
                        </span>
                      </div>
                      {/* Visual Proportional Bar */}
                      <div className="w-full bg-paper border-2 border-ink h-3 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-400"
                          style={{ width: barWidth }}
                        ></div>
                      </div>
                    </div>
                  );
                } else if (balance < 0) {
                  return (
                    <div
                      key={item.userId}
                      className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm"
                    >
                      <div className="flex justify-between items-center mb-2 text-red-600">
                        <span className="font-space font-bold">
                          {name} {name === "You" ? "owe" : "owes"} overall
                        </span>
                        <span className="font-dela text-lg">
                          Rs. {Math.abs(balance).toFixed(2)}
                        </span>
                      </div>
                      {/* Visual Proportional Bar */}
                      <div className="w-full bg-paper border-2 border-ink h-3 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-red-400"
                          style={{ width: barWidth }}
                        ></div>
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div
                      key={item.userId}
                      className="bg-white border-2 border-ink p-3 rounded-xl flex justify-between items-center shadow-brutal-sm opacity-60"
                    >
                      <span className="font-space font-bold">
                        {name} {name === "You" ? "are" : "is"} settled up
                      </span>
                      <span className="font-dela text-lg">Rs. 0.00</span>
                    </div>
                  );
                }
              })
            )}
          </div>
        </div>

        {/* SECTION 2: Pairwise Debts (Who pays who, action-oriented) */}
        <div>
          <h3 className="font-dela text-2xl uppercase mb-4 opacity-60">
            How to Settle
          </h3>
          <div className="flex flex-col gap-3">
            {pairwiseDebts.length === 0 ? (
              <p className="font-space font-bold opacity-60">
                No debts to settle.
              </p>
            ) : (
              pairwiseDebts.map((debt, index) => {
                const fromName = getMemberName(debt.from);
                const toName = getMemberName(debt.to);
                // Grammar check: "You owe" vs "Alice owes"
                const verb = fromName === "You" ? "owe" : "owes";

                return (
                  <div
                    key={index}
                    className="bg-acid border-2 border-ink p-4 rounded-xl flex items-center justify-between shadow-brutal-sm"
                  >
                    <div className="font-space font-bold">
                      <span className="underline decoration-2">{fromName}</span>{" "}
                      {verb}{" "}
                      <span className="underline decoration-2">{toName}</span>
                    </div>
                    <div className="font-dela text-xl">
                      Rs. {Number(debt.amount).toFixed(2)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
