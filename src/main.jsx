import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import AppShell from "./layouts/AppShell.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomeRedirect from "./components/HomeRedirect.jsx";

import Login from "./pages/Login.jsx";
import BloomBoardLogin from "./pages/BloomBoardLogin.jsx";
import NorthlineLogin from "./pages/NorthlineLogin.jsx";
import NorthlineFitness from "./pages/NorthlineFitness.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import BloomBoardDashboard from "./pages/BloomBoardDashboard.jsx";
import NorthlineDashboard from "./pages/NorthlineDashboard.jsx";
import AskAnything from "./pages/AskAnything.jsx";
import Settings from "./pages/Settings.jsx";
import Profile from "./pages/Profile.jsx";

import "./index.css";
import "./styles/family-themes.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router>
      <Routes>
        {/* Public login routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/bloomboard/login" element={<BloomBoardLogin />} />
        <Route path="/northline/login" element={<NorthlineLogin />} />

        {/* Protected app routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="northline/fitness" element={<NorthlineFitness />} />
          <Route index element={<HomeRedirect />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="bloomboard" element={<BloomBoardDashboard />} />
          <Route path="northline" element={<NorthlineDashboard />} />
          <Route path="ai" element={<AskAnything />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </React.StrictMode>
);