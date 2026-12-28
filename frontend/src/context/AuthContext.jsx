
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import api from "../services/api";

import { demoUser } from "../demo/demoData";

import {
  isDemoMode,
  startDemo,
  stopDemo,
  resetDemoData
} from "../demo/demoStorage";


const AuthContext = createContext(null);


export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);


  useEffect(() => {

    function handleUnauthorized() {

      if (!isDemoMode()) {
        setUser(null);
      }

    }

    window.addEventListener(
      "inventra:unauthorized",
      handleUnauthorized
    );


    async function initializeAuth() {

      // Restore an existing demo session
      if (isDemoMode()) {

        sessionStorage.removeItem(
          "inventra_access_token"
        );

        setUser({ ...demoUser });

        setLoading(false);

        return;

      }


      const token = sessionStorage.getItem(
        "inventra_access_token"
      );

      if (!token) {

        setLoading(false);

        return;

      }

      try {

        const response = await api.get(
          "/auth/me"
        );

        setUser(response.data);

      } catch {

        sessionStorage.removeItem(
          "inventra_access_token"
        );

        setUser(null);

      } finally {

        setLoading(false);

      }

    }

    initializeAuth();


    return () => {

      window.removeEventListener(
        "inventra:unauthorized",
        handleUnauthorized
      );

    };

  }, []);


  // Regular administrator or staff login
  async function login(username, password) {

    stopDemo();

    sessionStorage.removeItem(
      "inventra_access_token"
    );

    setUser(null);


    const formData = new URLSearchParams();

    formData.append("username", username);

    formData.append("password", password);

    formData.append("grant_type", "password");


    const response = await api.post(

      "/auth/login",

      formData,

      {
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded"
        }
      }

    );


    sessionStorage.setItem(

      "inventra_access_token",

      response.data.access_token

    );


    try {

      const profile = await api.get(
        "/auth/me"
      );

      setUser(profile.data);

      return profile.data;

    } catch (error) {

      sessionStorage.removeItem(
        "inventra_access_token"
      );

      setUser(null);

      throw error;

    }

  }


  // Start an independent sandbox session
  function loginDemo() {

    sessionStorage.removeItem(
      "inventra_access_token"
    );

    setUser(null);

    startDemo();

    const visitor = { ...demoUser };

    setUser(visitor);

    return visitor;

  }


  // Reset temporary demo inventory
  function resetDemo() {

    if (!isDemoMode()) {

      throw new Error(
        "Demo mode is not active."
      );

    }

    resetDemoData();

    window.location.reload();

  }


  async function register(userData) {

    if (isDemoMode()) {

      throw new Error(
        "Registration is unavailable in demo mode."
      );

    }

    const response = await api.post(

      "/auth/register",

      userData

    );

    return response.data;

  }


  function logout() {

    sessionStorage.removeItem(
      "inventra_access_token"
    );

    stopDemo();

    setUser(null);

  }


  return (

    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginDemo,
        resetDemo,
        register,
        logout,
        isDemo: user?.role === "demo",
        isAuthenticated: Boolean(user)
      }}
    >

      {children}

    </AuthContext.Provider>

  );

}


export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {

    throw new Error(
      "useAuth must be used inside AuthProvider."
    );

  }

  return context;

}
