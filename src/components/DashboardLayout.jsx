// src/components/DashboardLayout.jsx
import React, { useState, useEffect } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../../src/assets/Logo/logo-2.png";
import LoaderComponent from "./LoaderComponent"; // ✅ import loader

const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    navigate("/admin/login");
  };

  // Example: simulate API fetch when route changes
  useEffect(() => {
    setLoading(true);

    // fake API delay (replace with your real API fetch)
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-[#0d1754] text-white p-4">
        <img src={logo} alt="Logo" className="mb-4 bg-white p-2 rounded-lg" />

        <nav>
          <ul>
            <li className="mb-4">
              <Link
                to="/admin/dashboard"
                className={`block p-2 rounded ${
                  location.pathname === "/admin/dashboard" ? "bg-blue-600" : ""
                }`}
              >
                Dashboard
              </Link>
            </li>
            <li>
              <Link
                to="/admin/employees"
                className={`block p-2 rounded ${
                  location.pathname === "/admin/employees" ? "bg-blue-600" : ""
                }`}
              >
                Employees
              </Link>
            </li>
            <li>
              <Link
                to="/admin/attendance"
                className={`block p-2 rounded ${
                  location.pathname === "/admin/attendance" ? "bg-blue-600" : ""
                }`}
              >
                Attendance
              </Link>
            </li>
            <li>
              <Link
                to="/admin/leaves"
                className={`block p-2 rounded ${
                  location.pathname === "/admin/leaves" ? "bg-blue-600" : ""
                }`}
              >
                Leave Management
              </Link>
            </li>
            <li>
              <Link
                to="/admin/holidays"
                className={`block p-2 rounded ${
                  location.pathname === "/admin/holidays" ? "bg-blue-600" : ""
                }`}
              >
                Holidays
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Navbar */}
        <div className="flex justify-between items-center bg-white shadow px-6 py-3">
          <h1 className="text-xl font-bold uppercase underline">Admin Panel</h1>
          <button
            onClick={handleLogout}
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition"
          >
            Logout
          </button>
        </div>

        {/* Page Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {loading ? (
            <LoaderComponent text="Loading page..." variant="inline" />
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
