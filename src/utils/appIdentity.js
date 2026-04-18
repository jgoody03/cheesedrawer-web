// src/utils/appIdentity.js
import { APP_CONFIG } from "../config/appConfig";

const EMAIL_TO_APP = {
  "nicole@example.com": "cheesedrawer",
  "sophie@example.com": "bloomboard",
  "tripp@example.com": "northline",
};

export function getAppKeyForEmail(email) {
  if (!email) return "cheesedrawer";
  return EMAIL_TO_APP[email.trim().toLowerCase()] || "cheesedrawer";
}

export function getAppConfigForEmail(email) {
  const key = getAppKeyForEmail(email);
  return APP_CONFIG[key] || APP_CONFIG.cheesedrawer;
}

export function getHomePathForEmail(email) {
  return getAppConfigForEmail(email).homePath;
}