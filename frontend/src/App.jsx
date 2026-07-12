import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useContext } from "react";
import { AuthProvider, AuthContext } from "./context/AuthContext";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import CustomCursor from "./components/CustomCursor";
import Group from "./pages/Group";

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);

  //  backend /me  check
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-dela text-3xl uppercase">
        Loading...
      </div>
    );
  }

  // If the backend says no, boot them to the login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If they are valid, let them see the dashboard
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <CustomCursor />
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Auth type="login" />} />
          <Route path="/signup" element={<Auth type="signup" />} />

          {/* The Protected Dashboard Route */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          {/*Group Route */}
          <Route
            path="/groups/:id"
            element={
              <ProtectedRoute>
                <Group />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
