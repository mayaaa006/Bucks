import { useState, useEffect, useContext } from "react";
import { api } from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Balances({ group, refreshKey }) {
  const { user } = useContext(AuthContext);

  // NEW: Replaced netBalances with iOwe and iAmOwed
  const [iOwe, setIOwe] = useState(0);
  const [iAmOwed, setIAmOwed] = useState(0);
  const [pairwiseDebts, setPairwiseDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [viewAllModal, setViewAllModal] = useState(false);

  useEffect(() => {
    if (group?.id) fetchBalances();
  }, [group?.id, refreshKey]);

  const fetchBalances = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/groups/${group.id}/balances`);

      // NEW: Setting the state directly from your updated backend response
      setIOwe(response.data.iOwe || 0);
      setIAmOwed(response.data.iAmOwed || 0);
      setPairwiseDebts(response.data.pairwiseDebts || []);
    } catch (err) {
      setError("Failed to load balances. Have you added expenses yet?");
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
      <div className="font-space font-bold mt-8 animate-pulse">
        Calculating balances...
      </div>
    );
  if (error)
    return (
      <div className="bg-acid border-2 border-ink p-4 rounded-xl mt-8 font-space font-bold">
        {error}
      </div>
    );

  const previewPairwise = pairwiseDebts.slice(0, 3);
  const hasMore = pairwiseDebts.length > 3;

  const renderPairwiseDebt = (debt, index) => {
    const fromName = getMemberName(debt.from);
    const toName = getMemberName(debt.to);
    const verb = fromName === "You" ? "owe" : "owes";
    return (
      <div
        key={index}
        className="bg-acid border-2 border-ink p-4 rounded-xl flex items-center justify-between shadow-brutal-sm"
      >
        <div className="font-space font-bold">
          <span className="underline decoration-2">{fromName}</span> {verb}{" "}
          <span className="underline decoration-2">{toName}</span>
        </div>
        <div className="font-dela text-xl">
          Rs. {Number(debt.amount).toFixed(2)}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border-2 border-ink rounded-[32px] p-8 shadow-brutal h-fit flex flex-col">
      <h2 className="font-dela text-4xl uppercase mb-8">Group Balances</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1">
        {/* NEW: Clean, conditional rendering for Overall Standing */}
        <div>
          <h3 className="font-dela text-2xl uppercase mb-4 opacity-60">
            Overall Standing
          </h3>
          <div className="flex flex-col gap-4">
            {iAmOwed === 0 && iOwe === 0 ? (
              <p className="font-space font-bold opacity-60">
                You are settled up.
              </p>
            ) : (
              <>
                {iAmOwed > 0 && (
                  <div className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm">
                    <div className="flex justify-between items-center text-green-700">
                      <span className="font-space font-bold">You get back</span>
                      <span className="font-dela text-lg">
                        Rs. {iAmOwed.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
                {iOwe > 0 && (
                  <div className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm">
                    <div className="flex justify-between items-center text-red-600">
                      <span className="font-space font-bold">
                        You owe overall
                      </span>
                      <span className="font-dela text-lg">
                        Rs. {iOwe.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Pairwise Debts Preview */}
        <div>
          <h3 className="font-dela text-2xl uppercase mb-4 opacity-60">
            How to Settle
          </h3>
          <div className="flex flex-col gap-3">
            {previewPairwise.length === 0 ? (
              <p className="font-space font-bold opacity-60">
                No debts to settle.
              </p>
            ) : (
              previewPairwise.map(renderPairwiseDebt)
            )}
          </div>
        </div>
      </div>

      {hasMore && (
        <button
          onClick={() => setViewAllModal(true)}
          className="mt-8 font-space font-bold uppercase text-sm border-2 border-ink bg-paper py-3 rounded-xl hover:bg-ink hover:text-white transition-colors shadow-brutal-sm w-full"
        >
          View All Balances
        </button>
      )}

      {/* --- VIEW ALL MODAL --- */}
      {viewAllModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-6 pt-16 max-w-4xl w-full shadow-brutal-lg relative max-h-[90vh] overflow-hidden flex flex-col">
            <button
              onClick={() => setViewAllModal(false)}
              className="absolute top-4 right-4 bg-white border-2 border-ink rounded-full w-10 h-10 flex items-center justify-center font-dela text-xl hover:bg-red-400 hover:text-white transition-colors z-10"
            >
              X
            </button>
            <h2 className="font-dela text-3xl uppercase mb-6">All Balances</h2>
            <div className="overflow-y-auto pr-2 pb-4 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-dela text-xl uppercase mb-4 opacity-60">
                  Overall Standing
                </h3>
                <div className="flex flex-col gap-4">
                  {iAmOwed > 0 && (
                    <div className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm">
                      <div className="flex justify-between items-center text-green-700">
                        <span className="font-space font-bold">
                          You get back
                        </span>
                        <span className="font-dela text-lg">
                          Rs. {iAmOwed.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                  {iOwe > 0 && (
                    <div className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm">
                      <div className="flex justify-between items-center text-red-600">
                        <span className="font-space font-bold">
                          You owe overall
                        </span>
                        <span className="font-dela text-lg">
                          Rs. {iOwe.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-dela text-xl uppercase mb-4 opacity-60">
                  How to Settle
                </h3>
                <div className="flex flex-col gap-3">
                  {pairwiseDebts.map(renderPairwiseDebt)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
