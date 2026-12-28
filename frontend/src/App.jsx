
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Sales from "./pages/Sales";
import Alerts from "./pages/Alerts";
import Forecast from "./pages/Forecast";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

import Login from "./pages/Login";

import "./App.css";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import DemoAllowedRoute from "./components/DemoAllowedRoute";
import DemoBanner from "./components/DemoBanner";
import Users from "./pages/Users";
import Transactions from "./pages/Transactions";
import ActivityLogs from "./pages/ActivityLogs";

function DashboardLayout() {

  return (

    <div className="app-layout">

      <Sidebar />

      <main className="main-content">

        <DemoBanner />

        <Routes>

          <Route path="/" element={<Dashboard />} />

          <Route
            path="/products"
            element={<Products />}
          />

          <Route
            path="/sales"
            element={<Sales />}
          />

          <Route
            path="/alerts"
            element={<Alerts />}
          />

          <Route
            path="/forecast"
            element={<Forecast />}
          />

          <Route
            path="/reports"
            element={
              <DemoAllowedRoute>
                <Reports />
              </DemoAllowedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <AdminRoute>
                <Settings />
              </AdminRoute>
            }
          />

          <Route
            path="/users"
            element={
              <AdminRoute>
                <Users />
              </AdminRoute>
            }
          />

          <Route
            path="/transactions"
            element={
              <AdminRoute>
                <Transactions />
              </AdminRoute>
            }
          />

          <Route
            path="/activity-logs"
            element={
              <AdminRoute>
                <ActivityLogs />
              </AdminRoute>
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>

      </main>

    </div>

  );

}


export default function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <Routes>

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Navigate to="/login" replace />}
          />

          <Route
             path="/*"
             element={
               <ProtectedRoute>
               <DashboardLayout />
               </ProtectedRoute>
             }
            />

        </Routes>

      </AuthProvider>

    </BrowserRouter>

  );

}
