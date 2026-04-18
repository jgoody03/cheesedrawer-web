import { db } from "../firebase";
import { doc, serverTimestamp, setDoc, getDoc } from "firebase/firestore";

function makeInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "CHEESE-";
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export async function createHouseholdForUser({ user, name }) {
  const householdId = user.uid; // simplest: household id = your uid (works great for 2-person)
  const householdRef = doc(db, "households", householdId);

  const inviteCode = makeInviteCode();

  await setDoc(
    householdRef,
    {
      createdAt: serverTimestamp(),
      createdBy: user.uid,
      name: name || "Household",
      inviteCode,
    },
    { merge: true }
  );

  // add member doc
  await setDoc(doc(db, "households", householdId, "members", user.uid), {
    uid: user.uid,
    role: "owner",
    displayName: user.email || "Owner",
    joinedAt: serverTimestamp(),
  });

  return { householdId, inviteCode };
}

export async function joinHouseholdByCode({ user, householdId, inviteCode }) {
  const householdRef = doc(db, "households", householdId);
  const snap = await getDoc(householdRef);
  if (!snap.exists()) throw new Error("Household not found.");

  const data = snap.data();
  if (!data?.inviteCode || data.inviteCode !== inviteCode) {
    throw new Error("Invite code is incorrect.");
  }

  await setDoc(doc(db, "households", householdId, "members", user.uid), {
    uid: user.uid,
    role: "member",
    displayName: user.email || "Member",
    joinedAt: serverTimestamp(),
  });

  return true;
}
