import { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { api } from "../api/axios";
import Button from "../components/Button";

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const [modalType, setModalType] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const [newGroupCode, setNewGroupCode] = useState("");
  const [error, setError] = useState("");
  const [globalBalance, setGlobalBalance] = useState(null);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoadingGroups(true);
      const response = await api.get("/api/groups");
      setGroups(response.data.groups);

      const balanceRes = await api.get("/api/users/me/balances");
      setGlobalBalance(balanceRes.data);
    } catch (err) {
      console.error("Failed to fetch groups");
    } finally {
      setLoadingGroups(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await api.post("/api/groups", { name: inputValue });
      setNewGroupCode(response.data.group.inviteCode);
      setModalType("success");
      setInputValue("");
      fetchGroups();
    } catch (err) {
      setError("Failed to create group.");
    }
  };

  const handleJoinGroup = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/groups/groupMember", { name: inputValue });
      setModalType(null);
      setInputValue("");
      fetchGroups();
    } catch (err) {
      if (err.response?.status === 409) setError("Already in this group!");
      else if (err.response?.status === 404) setError("Invalid code.");
      else setError("Something went wrong.");
    }
  };

  return (
    <div className="min-h-screen p-4">
      <nav className="flex justify-between items-center mb-8 border-2 border-ink bg-paper p-4 rounded-xl shadow-brutal-sm">
        <div className="font-dela text-2xl uppercase">Bucks</div>
        <Button
          variant="nav"
          onClick={() => {
            logout();
            navigate("/");
          }}
        >
          Logout
        </Button>
      </nav>

      <main className="max-w-6xl mx-auto">
        <div className="bg-acid border-2 border-ink rounded-[32px] p-8 shadow-brutal mb-12">
          <h1 className="font-dela text-5xl uppercase mb-2">
            Hi, {user?.name || "User"}!
          </h1>
          {globalBalance && (
            <div className="mt-6 flex flex-wrap gap-4">
              <div className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm">
                <p className="font-space font-bold opacity-60 text-sm uppercase">
                  Total You Paid
                </p>
                <p className="font-dela text-2xl">
                  Rs.{Number(globalBalance.totalPaid).toFixed(2)}
                </p>
              </div>
              <div className="bg-white border-2 border-ink p-4 rounded-xl shadow-brutal-sm">
                <p className="font-space font-bold opacity-60 text-sm uppercase">
                  Total You Owe
                </p>
                <p className="font-dela text-2xl">
                  Rs.{Number(globalBalance.totalOwed).toFixed(2)}
                </p>
              </div>
              <div
                className={`border-2 border-ink p-4 rounded-xl shadow-brutal-sm ${globalBalance.netBalance >= 0 ? "bg-green-300" : "bg-red-300"}`}
              >
                <p className="font-space font-bold text-ink opacity-80 text-sm uppercase">
                  Net Standing
                </p>
                <p className="font-dela text-2xl text-ink">
                  {globalBalance.netBalance >= 0 ? "+" : "-"}Rs.
                  {Math.abs(globalBalance.netBalance).toFixed(2)}
                </p>
              </div>
            </div>
          )}
          <p className="font-space text-xl font-bold">
            Manage your squads and track expenses.
          </p>
        </div>

        <div className="flex justify-between items-end mb-8">
          <h2 className="font-dela text-4xl uppercase">Your Groups</h2>
          <div className="flex gap-4">
            <Button variant="nav" onClick={() => setModalType("join")}>
              Join Group
            </Button>
            <Button variant="primary" onClick={() => setModalType("create")}>
              + New Group
            </Button>
          </div>
        </div>

        {loadingGroups ? (
          <div className="font-dela text-2xl uppercase animate-pulse">
            Loading squads...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((group) => (
              <div
                key={group.id}
                onClick={() => navigate(`/groups/${group.id}`)}
                className="bg-paper border-2 border-ink rounded-2xl p-6 shadow-brutal hover:-translate-y-1 hover:shadow-brutal-sm transition-all cursor-pointer h-48 flex flex-col justify-between"
              >
                <h3 className="font-dela text-2xl uppercase truncate">
                  {group.name}
                </h3>
                <div>
                  <p className="font-space font-bold text-sm opacity-60 uppercase mb-1">
                    Invite Code
                  </p>
                  <div className="bg-ink text-acid font-space font-bold px-3 py-1 inline-block rounded">
                    {group.inviteCode}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* MODALS */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-8 max-w-md w-full shadow-brutal-lg relative">
            <button
              onClick={() => {
                setModalType(null);
                setError("");
              }}
              className="absolute top-6 right-6 font-dela text-xl hover:text-acid"
            >
              X
            </button>
            {modalType === "success" ? (
              <div className="text-center mt-4">
                <h2 className="font-dela text-3xl uppercase mb-4">
                  Squad Created!
                </h2>
                <div className="bg-ink text-acid font-space font-bold text-2xl py-4 rounded-xl mb-6 shadow-brutal-sm">
                  {newGroupCode}
                </div>
                <Button
                  variant="nav"
                  onClick={() => setModalType(null)}
                  className="w-full"
                >
                  Done
                </Button>
              </div>
            ) : (
              <form
                onSubmit={
                  modalType === "create" ? handleCreateGroup : handleJoinGroup
                }
              >
                <h2 className="font-dela text-3xl uppercase mb-6">
                  {modalType === "create"
                    ? "Name your squad"
                    : "Enter Invite Code"}
                </h2>
                {error && (
                  <div className="bg-ink text-acid font-space font-bold p-3 rounded-lg border-2 border-ink mb-4">
                    {error}
                  </div>
                )}
                <input
                  type="text"
                  className="w-full p-4 rounded-xl border-2 border-ink font-space font-bold mb-6"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  required
                />
                <Button variant="primary" type="submit" className="w-full">
                  {modalType === "create" ? "Create Group" : "Join Group"}
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
