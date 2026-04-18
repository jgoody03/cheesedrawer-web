import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import AppShell from "./layouts/AppShell.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomeRedirect from "./components/HomeRedirect.jsx";

import Login from "./pages/Login.jsx";
import BloomBoardLogin from "./pages/BloomBoardLogin.jsx";
import NorthlineLogin from "./pages/NorthlineLogin.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import BloomBoardDashboard from "./pages/BloomBoardDashboard.jsx";
import NorthlineDashboard from "./pages/NorthlineDashboard.jsx";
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
import "./styles/family-themes.css";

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
        {/* Public branded logins */}
        <Route path="/login" element={<Login />} />
        <Route path="/bloomboard/login" element={<BloomBoardLogin />} />
        <Route path="/northline/login" element={<NorthlineLogin />} />

        {/* Private app */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<HomeRedirect />} />

          <Route path="dashboard" element={<Dashboard />} />
          <Route path="bloomboard" element={<BloomBoardDashboard />} />
          <Route path="northline" element={<NorthlineDashboard />} />

          <Route path="recipes" element={<Recipes />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="lists" element={<Lists />} />
          <Route path="groceries" element={<Groceries />} />
          <Route path="groceries/shop" element={<GroceriesShop />} />
          <Route path="ai" element={<AskAnything />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />

          <Route path="christmas-song" element={<ChristmasSongPlayer />} />
          <Route path="song" element={<ChristmasSongPlayer />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </React.StrictMode>
);