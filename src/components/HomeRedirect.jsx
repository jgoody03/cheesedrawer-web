// src/components/HomeRedirect.jsx
import { Navigate, useOutletContext } from "react-router-dom";
import { auth } from "../firebase";
import { getHomePathForEmail } from "../utils/appIdentity";

export default function HomeRedirect() {
  const outletContext = useOutletContext() || {};
  const user = outletContext.user || auth.currentUser || null;

  const destination = getHomePathForEmail(user?.email);

  return <Navigate to={destination} replace />;
}