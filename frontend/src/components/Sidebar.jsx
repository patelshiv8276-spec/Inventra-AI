
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Bell,
  BrainCircuit,
  BarChart3,
  Settings,
  Boxes,
  LogOut,
  UserCircle,
  Users,
  History,
  Activity
} from "lucide-react";

import { useAuth } from "../context/AuthContext";


const menuItems = [

  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard
  },

  {
    name: "Products",
    path: "/products",
    icon: Package
  },

  {
    name: "Sales",
    path: "/sales",
    icon: ShoppingCart
  },

  {
    name: "Stock Alerts",
    path: "/alerts",
    icon: Bell
  },

  {
    name: "AI Forecast",
    path: "/forecast",
    icon: BrainCircuit
  },

  {
    name: "Reports",
    path: "/reports",
    icon: BarChart3,
    adminOnly: true,
    demoAllowed: true
  },

  {
    name: "Transactions",
    path: "/transactions",
    icon: History,
    adminOnly: true
  },

  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
    adminOnly: true
  },

  {
    name: "User Management",
    path: "/users",
    icon: Users,
    adminOnly: true
  },

  {
    name: "Activity Logs",
    path: "/activity-logs",
    icon: Activity,
    adminOnly: true
  }

];


export default function Sidebar() {

  const { user, logout } = useAuth();

  const navigate = useNavigate();


  let businessName = "Inventra AI";

  try {

    const preferences = JSON.parse(
      localStorage.getItem("inventra_settings") || "{}"
    );

    businessName =
      preferences.businessName || "Inventra AI";

  } catch {

    businessName = "Inventra AI";

  }


  function handleLogout() {

    logout();

    navigate("/login", { replace: true });

  }


  return (

    <aside className="sidebar">

      <div className="brand">

        <Boxes size={30} />

        <div>

          <h2>{businessName}</h2>

          <p>Inventory Management</p>

        </div>

      </div>


      <p className="menu-label">MAIN MENU</p>


      <nav className="sidebar-navigation">

        {menuItems.filter(item =>
          !item.adminOnly ||
          user?.role === "admin" ||
          (user?.role === "demo" && item.demoAllowed)
        ).map(item => {

            const Icon = item.icon;

            return (

              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
              >

                <Icon size={21} />

                <span>{item.name}</span>

              </NavLink>

            );

          })}

      </nav>


      <div className="sidebar-account">

        <div className="sidebar-user">

          <div className="user-avatar">

            <UserCircle size={28} />

          </div>


          <div className="sidebar-user-info">

            <strong>
              {user?.role === "demo"
                ? "Demo Visitor"
                : user?.username || "User"}
            </strong>

            <span>
              {user?.role === "demo"
                ? "Sandbox Mode"
                : user?.role || "Staff"}
            </span>

          </div>

        </div>


        <button
          className="logout-button"
          onClick={handleLogout}
          aria-label="Sign out"
          title="Sign out"
        >

          <LogOut size={19} />

          <span>Sign Out</span>

        </button>

      </div>

    </aside>

  );

}
