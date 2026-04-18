// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import AppShell from "./layouts/AppShell.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Recipes from "./pages/Recipes.jsx";
import Inventory from "./pages/Inventory.jsx";
import Lists from "./pages/Lists.jsx";
import AskAnything from "./pages/AskAnything.jsx";
import Settings from "./pages/Settings.jsx";
import Profile from "./pages/Profile.jsx";
import Groceries from "./pages/Groceries";
import GroceriesShop from "./pages/GroceriesShop.jsx";

import ChristmasSongPlayer from "./pages/ChristmasSongPlayer.jsx";

import "./index.css";

// Register service worker (safe to keep)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/service-worker.js")
    .then((reg) => {
      reg.update().catch(() => {});
    })
    .catch((err) => console.error("Service worker registration failed:", err));
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />

        {/* Private */}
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
          <Route path="groceries" element={<Groceries />} />
          <Route path="groceries/shop" element={<GroceriesShop />} />
          <Route path="ai" element={<AskAnything />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />

          {/* Song player (keep old link + add a cleaner one) */}
          <Route path="christmas-song" element={<ChristmasSongPlayer />} />
          <Route path="song" element={<ChristmasSongPlayer />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </React.StrictMode>
);