
import { Navigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

import { useAuth } from "../context/AuthContext";


export default function AdminRoute({ children }) {

  const { user, loading } = useAuth();

  if (loading) {

    return (
      <div className="message">
        Checking permissions...
      </div>
    );

  }

  if (!user) {

    return <Navigate to="/login" replace />;

  }

  if (user.role !== "admin") {

    return (

      <div className="panel access-denied">

        <ShieldAlert size={56} />

        <h2>Access Denied</h2>

        <p>
          Administrator permissions are required
          to access this page.
        </p>

      </div>

    );

  }

  return children;

}
