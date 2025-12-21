// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import AppShell from "./layouts/AppShell.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import GroceriesShop from "./pages/GroceriesShop.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Recipes from "./pages/Recipes.jsx";
import Inventory from "./pages/Inventory.jsx";
import Lists from "./pages/Lists.jsx";
import AskAnything from "./pages/AskAnything.jsx";
import Settings from "./pages/Settings.jsx";
import Profile from "./pages/Profile.jsx";
import Groceries from "./pages/Groceries";

import "./index.css";
import "./styles/christmas.css"; // ✅ import AFTER index.css
// Register service worker ASAP (still safe for Vite/Firebase)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/service-worker.js")
    .then((reg) => {
      // Optional: keep updated SWs applying quickly
      reg.update().catch(() => {});
    })
    .catch((err) => console.error("Service worker registration failed:", err));
}

try {
  const savedSnow = localStorage.getItem("cd_snow_mode") || "cozy";
  document.body.dataset.snow = savedSnow;
} catch {}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router>
      <Routes>
        {/* Public login route */}
        <Route path="/login" element={<Login />} />

        {/* Private app routes – must be logged in */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="recipes" element={<Recipes />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="lists" element={<Lists />} />
          <Route path="groceries" element={<Groceries />} /> {/* ✅ FIXED */}
          <Route path="ai" element={<AskAnything />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="groceries/shop" element={<GroceriesShop />} />

        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </React.StrictMode>
);

