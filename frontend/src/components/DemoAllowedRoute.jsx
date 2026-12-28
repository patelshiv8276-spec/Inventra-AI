
import { Navigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";


export default function DemoAllowedRoute({ children }) {

  const { user, loading } = useAuth();


  if (loading) {

    return (
      <div className="message">
        Loading...
      </div>
    );

  }


  if (!user) {

    return <Navigate to="/login" replace />;

  }


  if (
    user.role !== "admin" &&
    user.role !== "demo"
  ) {

    return <Navigate to="/" replace />;

  }


  return children;

}
