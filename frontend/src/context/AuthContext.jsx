import { createContext, useState, useEffect } from "react";
import { api } from "../api/axios";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if a valid cookie exists when the app first loads
  useEffect(() => {
    const fetchMe = async () => {
      try {
        const response = await api.get("/api/auth/me"); // Added prefix
        setUser({ name: response.data.user, email: response.data.email });
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchMe();
  }, []);

  const login = async (email, password) => {
    await api.post("/api/auth/login", { email, password }); // Added prefix
    // If login succeeds, fetch the user details to update the UI
    const meResponse = await api.get("/api/auth/me"); // Added prefix
    setUser({ name: meResponse.data.user, email: meResponse.data.email });
  };

  const signup = async (name, email, password) => {
    await api.post("/api/auth/signup", { name, email, password }); // Added prefix
    // Fetch user details since signup now sets the cookie
    const meResponse = await api.get("/api/auth/me"); // Added prefix
    setUser({ name: meResponse.data.user, email: meResponse.data.email });
  };

  const logout = async () => {
    // backend /logout route that clears the cookie
    // await api.post('/api/auth/logout');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
