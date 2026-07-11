import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import Button from "../components/Button";

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/"); // Send them back to the public landing page
  };

  return (
    <div className="min-h-screen relative overflow-hidden p-4">
      {/* Dashboard Nav */}
      <nav className="flex justify-between items-center mb-12 border-2 border-ink bg-paper p-4 rounded-xl shadow-brutal-sm">
        <div className="font-dela text-2xl uppercase tracking-tighter">
          Bucks
        </div>
        <Button variant="nav" onClick={handleLogout}>
          Logout
        </Button>
      </nav>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto mt-20">
        <div className="bg-acid border-2 border-ink rounded-[32px] p-12 shadow-brutal-lg relative hover:-translate-y-2 hover:shadow-none transition-transform">
          <div className="absolute -top-6 -left-6 bg-ink text-paper border-2 border-ink rounded-full w-16 h-16 flex items-center justify-center shadow-brutal rotate-[-12deg]">
            <span className="font-dela text-2xl">!</span>
          </div>

          {/* Displaying the data fetched from your Express /me route */}
          <h1 className="font-dela text-6xl uppercase mb-4 glitch-hover">
            Hi, {user?.name || "User"}!
          </h1>

          <p className="font-space text-2xl font-bold">
            Welcome to your dashboard. The backend connection is officially
            alive.
          </p>
        </div>
      </main>
    </div>
  );
}
