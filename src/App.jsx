// src/App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AdminLogin from "./components/AdminLogin";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./components/Dashboard";
import Employees from "./components/Employees";
import Attendance from "./components/Attendance";
import LeaveManagement from "./components/LeaveManagement";
import Holidays from "./components/Holidays";
import ProtectedRoute from "./components/ProtectedRoute";
import LoaderComponent from "./components/LoaderComponent";

function App() {
  return (
    <Router>
      <Routes>
        {/* Admin Login */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Protected Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="employees" element={<Employees />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="leaves" element={<LeaveManagement />} />
          <Route path="holidays" element={<Holidays />} />
        </Route>

        <Route path="/loader" element={<LoaderComponent text="Custom Loader..." />} />

        {/* Default fallback */}
        <Route path="*" element={<Navigate to="/admin/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
