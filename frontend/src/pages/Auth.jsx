import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import { AuthContext } from "../context/AuthContext";

export default function Auth({ type = "login" }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const isLogin = type === "login";
  const navigate = useNavigate();
  const { login, signup } = useContext(AuthContext);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors on new submission

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await signup(formData.name, formData.email, formData.password);
      }
      navigate("/dashboard"); // Redirect to landing page on success
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Invalid email or password.");
      } else if (err.response?.status === 500) {
        setError("That email is already registered.");
      } else {
        setError("Something went wrong. Try again.");
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* to get back to the landing page */}
      <button
        onClick={() => navigate("/")}
        className="absolute top-8 left-8 font-dela uppercase text-xl hover:text-acid transition-colors"
      >
        ← Back
      </button>

      <div className="bg-paper border-2 border-ink rounded-[32px] p-10 max-w-md w-full shadow-brutal-lg relative z-10">
        <div className="absolute -top-6 -right-6 bg-acid border-2 border-ink rounded-full w-16 h-16 flex items-center justify-center shadow-brutal rotate-12">
          <span className="font-dela text-2xl">*</span>
        </div>

        <h2 className="font-dela text-5xl mb-2 glitch-hover uppercase">
          {isLogin ? "Log In" : "Sign Up"}
        </h2>
        <p className="font-space mb-8 font-bold text-lg">
          {isLogin
            ? "Welcome back to the chaos."
            : "Join the financial revolution."}
        </p>
        {error && (
          <div className="bg-ink text-acid font-space font-bold p-4 rounded-xl border-2 border-ink shadow-brutal-sm mb-6">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {!isLogin && (
            <input
              type="text"
              placeholder="Full Name"
              className="p-4 rounded-xl border-2 border-ink bg-white font-space font-bold focus:outline-none focus:shadow-brutal-sm transition-all"
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            className="p-4 rounded-xl border-2 border-ink bg-white font-space font-bold focus:outline-none focus:shadow-brutal-sm transition-all"
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            required
          />

          {/* Password Input with Toggle */}
          <div className="relative w-full">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              className="p-4 w-full rounded-xl border-2 border-ink bg-white font-space font-bold focus:outline-none focus:shadow-brutal-sm transition-all pr-20"
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 font-dela text-sm uppercase hover:text-acid transition-colors"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <Button variant="primary" type="submit" className="mt-4 w-full">
            {isLogin ? "Enter" : "Create Account"}
          </Button>
        </form>

        {/* Toggle between Login and Signup */}
        <div className="mt-8 text-center font-space font-bold">
          {isLogin ? (
            <p>
              Don't have an account?{" "}
              <Link
                to="/signup"
                className="text-acid hover:text-ink underline decoration-2 underline-offset-4 transition-colors"
              >
                Sign Up
              </Link>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-acid hover:text-ink underline decoration-2 underline-offset-4 transition-colors"
              >
                Log In
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
