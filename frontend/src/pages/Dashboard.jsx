import { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { api } from "../api/axios";
import Button from "../components/Button";

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // 1. Grid State
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  // 2. Modals State
  const [modalType, setModalType] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const [newGroupCode, setNewGroupCode] = useState("");
  const [error, setError] = useState("");

  // 3. Active Group State (For viewing a specific group)
  const [activeGroup, setActiveGroup] = useState(null);
  const [actionError, setActionError] = useState(""); // For 403 Forbidden errors

  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoadingGroups(true);
      const response = await api.get("/api/groups");
      setGroups(response.data.groups);
    } catch (err) {
      console.error("Failed to fetch groups", err);
    } finally {
      setLoadingGroups(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  // --- CREATE & JOIN ---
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
      setError("Failed to create group. Try again.");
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
      if (err.response?.status === 409) {
        setError("You are already in this group!");
      } else if (err.response?.status === 404) {
        setError("Invalid invite code.");
      } else {
        setError("Something went wrong.");
      }
    }
  };

  // --- NEW: VIEW, REMOVE MEMBER, & DELETE GROUP ---
  const fetchGroupDetails = async (id) => {
    try {
      const response = await api.get(`/api/groups/${id}`);
      setActiveGroup(response.data);
      setActionError("");
    } catch (err) {
      console.error("Failed to fetch group details");
    }
  };

  // --- TRIGGER CONFIRMATION POPUPS ---
  const promptRemoveMember = (memberId, memberName) => {
    setConfirmAction({ type: "member", id: memberId, name: memberName });
  };

  const promptDeleteGroup = () => {
    setConfirmAction({ type: "group" });
  };

  // --- EXECUTE THE API CALLS ---
  const executeRemoveMember = async () => {
    setActionError("");
    try {
      await api.delete(
        `/api/groups/${activeGroup.id}/members/${confirmAction.id}`,
      );
      setConfirmAction(null); // Close modal
      fetchGroupDetails(activeGroup.id); // Refresh list
    } catch (err) {
      if (err.response?.status === 403) {
        setActionError("Only the group creator can remove members!");
      } else {
        setActionError("Failed to remove member.");
      }
      setConfirmAction(null);
    }
  };

  const executeDeleteGroup = async () => {
    setActionError("");
    try {
      await api.delete(`/api/groups/${activeGroup.id}`);
      setActiveGroup(null);
      setConfirmAction(null); // Close modal
      fetchGroups();
    } catch (err) {
      if (err.response?.status === 403) {
        setActionError("Only the group creator can delete this squad!");
      } else {
        setActionError("Failed to delete group.");
      }
      setConfirmAction(null);
    }
  };

  const closeModal = () => {
    setModalType(null);
    setInputValue("");
    setError("");
  };

  return (
    <div className="min-h-screen relative overflow-hidden p-4">
      {/* Dashboard Nav */}
      <nav className="flex justify-between items-center mb-8 border-2 border-ink bg-paper p-4 rounded-xl shadow-brutal-sm">
        <div className="font-dela text-2xl uppercase tracking-tighter">
          Bucks
        </div>
        <Button variant="nav" onClick={handleLogout}>
          Logout
        </Button>
      </nav>

      <main className="max-w-6xl mx-auto">
        {/* CONDITIONAL RENDER: Group Details OR Grid */}
        {activeGroup ? (
          /* --- ACTIVE GROUP VIEW --- */
          <div className="animate-fade-in">
            <button
              onClick={() => setActiveGroup(null)}
              className="mb-6 font-space font-bold uppercase hover:text-acid transition-colors"
            >
              ← Back to Squads
            </button>

            <div className="bg-paper border-2 border-ink rounded-[32px] p-8 shadow-brutal relative mb-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                  <h1 className="font-dela text-5xl uppercase mb-2">
                    {activeGroup.name}
                  </h1>
                  <p className="font-space font-bold text-lg opacity-60">
                    Invite Code:
                    <span className="text-ink bg-acid px-3 py-1 rounded ml-2 border-2 border-ink shadow-brutal-sm">
                      {activeGroup.inviteCode}
                    </span>
                  </p>
                </div>
                <button
                  onClick={promptDeleteGroup}
                  className="bg-ink text-paper font-dela uppercase px-6 py-3 rounded-xl hover:text-red-400 transition-colors"
                >
                  Delete Squad
                </button>
              </div>

              {/* Error block for 403 Forbidden actions */}
              {actionError && (
                <div className="bg-acid text-ink border-2 border-ink p-4 rounded-xl font-space font-bold mb-8 shadow-brutal-sm">
                  {actionError}
                </div>
              )}

              <h2 className="font-dela text-3xl uppercase mb-6">
                Members ({activeGroup.members.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGroup.members.map((member) => (
                  <div
                    key={member.id}
                    className="border-2 border-ink p-4 rounded-xl flex justify-between items-center bg-white shadow-brutal-sm"
                  >
                    <div>
                      <p className="font-dela text-xl uppercase truncate">
                        {member.name}
                      </p>
                      <p className="font-space text-sm opacity-60 truncate">
                        {member.email}
                      </p>
                    </div>
                    <button
                      onClick={() => promptRemoveMember(member.id, member.name)}
                      className="font-space font-bold text-sm underline hover:text-red-500 uppercase ml-4"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* --- MAIN DASHBOARD GRID --- */
          <div className="animate-fade-in">
            {/* Welcome Header */}
            <div className="bg-acid border-2 border-ink rounded-[32px] p-8 shadow-brutal relative mb-12">
              <h1 className="font-dela text-5xl uppercase mb-2 glitch-hover">
                Hi, {user?.name || "User"}!
              </h1>
              <p className="font-space text-xl font-bold">
                Manage your squads and track expenses.
              </p>
            </div>

            {/* Group Controls */}
            <div className="flex justify-between items-end mb-8">
              <h2 className="font-dela text-4xl uppercase">Your Groups</h2>
              <div className="flex gap-4">
                <Button variant="nav" onClick={() => setModalType("join")}>
                  Join Group
                </Button>
                <Button
                  variant="primary"
                  className="!py-2 !px-6"
                  onClick={() => setModalType("create")}
                >
                  + New Group
                </Button>
              </div>
            </div>

            {/* Groups Grid */}
            {loadingGroups ? (
              <div className="font-dela text-2xl uppercase animate-pulse">
                Loading squads...
              </div>
            ) : groups.length === 0 ? (
              <div className="bg-paper border-2 border-ink border-dashed rounded-[32px] p-12 text-center">
                <p className="font-space text-2xl font-bold opacity-60">
                  You aren't in any groups yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {groups.map((group) => (
                  <div
                    key={group.id}
                    onClick={() => fetchGroupDetails(group.id)}
                    className="bg-paper border-2 border-ink rounded-2xl p-6 shadow-brutal hover:-translate-y-1 hover:shadow-brutal-sm transition-all flex flex-col justify-between h-48 cursor-pointer group"
                  >
                    <h3 className="font-dela text-2xl uppercase truncate">
                      {group.name}
                    </h3>
                    <div>
                      <p className="font-space font-bold text-sm opacity-60 mb-1 uppercase">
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
          </div>
        )}
      </main>

      {/* CONFIRMATION MODAL */}
      {confirmAction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-acid border-2 border-ink rounded-[32px] p-8 max-w-sm w-full shadow-brutal-lg relative text-center">
            <div className="w-16 h-16 bg-ink text-paper border-2 border-ink rounded-full flex items-center justify-center mx-auto mb-6 shadow-brutal rotate-[-12deg]">
              <span className="font-dela text-3xl">?</span>
            </div>

            <h2 className="font-dela text-3xl uppercase mb-4">Are you sure?</h2>

            <p className="font-space font-bold mb-8">
              {confirmAction.type === "group"
                ? "This will permanently delete the squad and kick everyone out."
                : `This will remove ${confirmAction.name} from the squad.`}
            </p>

            <div className="flex gap-4">
              <Button
                variant="secondary"
                onClick={() => setConfirmAction(null)}
                className="w-full"
              >
                Cancel
              </Button>
              <button
                onClick={
                  confirmAction.type === "group"
                    ? executeDeleteGroup
                    : executeRemoveMember
                }
                className="w-full bg-ink text-paper font-dela uppercase border-2 border-ink rounded-xl hover:text-red-400 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-paper border-2 border-ink rounded-[32px] p-8 max-w-md w-full shadow-brutal-lg relative">
            <button
              onClick={closeModal}
              className="absolute top-6 right-6 font-dela text-xl hover:text-acid"
            >
              X
            </button>

            {/* Success Popup */}
            {modalType === "success" ? (
              <div className="text-center mt-4">
                <div className="w-16 h-16 bg-acid border-2 border-ink rounded-full flex items-center justify-center mx-auto mb-6 shadow-brutal rotate-12">
                  <span className="font-dela text-3xl">✓</span>
                </div>
                <h2 className="font-dela text-3xl uppercase mb-4">
                  Squad Created!
                </h2>
                <p className="font-space font-bold mb-4">
                  Share this code with your friends so they can join.
                </p>
                <div
                  onClick={() => {
                    navigator.clipboard.writeText(newGroupCode);
                    alert("Code copied!");
                  }}
                  className="bg-ink text-acid font-space font-bold text-2xl py-4 rounded-xl cursor-pointer hover:bg-ink/90 transition-colors mb-6 shadow-brutal-sm"
                >
                  {newGroupCode}
                </div>
                <Button variant="nav" onClick={closeModal} className="w-full">
                  Done
                </Button>
              </div>
            ) : (
              /* Create / Join Form */
              <div className="mt-2">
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

                <form
                  onSubmit={
                    modalType === "create" ? handleCreateGroup : handleJoinGroup
                  }
                >
                  <input
                    type="text"
                    placeholder={
                      modalType === "create"
                        ? "e.g. Miami Trip"
                        : "5-character code"
                    }
                    className="w-full p-4 rounded-xl border-2 border-ink font-space font-bold mb-6 focus:outline-none focus:shadow-brutal-sm"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    required
                  />
                  <Button variant="primary" type="submit" className="w-full">
                    {modalType === "create" ? "Create Group" : "Join Group"}
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
