import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  addDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { NORTHLINE_HYBRID_PLAN, NORTHLINE_PLAN_ID } from "../data/northlineFitnessPlan";

function userRef(uid) {
  return doc(db, "users", uid);
}

function configRef(uid) {
  return doc(db, "users", uid, "northlineFitness", "config");
}

function planRef(uid, planId = NORTHLINE_PLAN_ID) {
  return doc(db, "users", uid, "northlineWorkoutPlans", planId);
}

function sessionsCol(uid) {
  return collection(db, "users", uid, "northlineWorkoutSessions");
}

export async function seedNorthlineFitnessIfNeeded(uid) {
  if (!uid) throw new Error("uid is required");

  const cfgRef = configRef(uid);
  const planDocumentRef = planRef(uid, NORTHLINE_PLAN_ID);

  const [cfgSnap, planSnap] = await Promise.all([
    getDoc(cfgRef),
    getDoc(planDocumentRef),
  ]);

  if (!planSnap.exists()) {
    await setDoc(planDocumentRef, {
      ...NORTHLINE_HYBRID_PLAN,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (!cfgSnap.exists()) {
    await setDoc(cfgRef, {
      activePlanId: NORTHLINE_PLAN_ID,
      goal: "Strength, golf performance, conditioning",
      preferredUnits: "lb",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await setDoc(
    userRef(uid),
    {
      hasNorthlineFitness: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return { activePlanId: NORTHLINE_PLAN_ID };
}

export async function getFitnessConfig(uid) {
  if (!uid) throw new Error("uid is required");

  const snap = await getDoc(configRef(uid));
  return snap.exists() ? snap.data() : null;
}

export async function getActiveWorkoutPlan(uid) {
  if (!uid) throw new Error("uid is required");

  const config = await getFitnessConfig(uid);
  const activePlanId = config?.activePlanId || NORTHLINE_PLAN_ID;

  const snap = await getDoc(planRef(uid, activePlanId));

  if (!snap.exists()) {
    return null;
  }

  return {
    id: snap.id,
    ...snap.data(),
  };
}

export async function saveWorkoutSession(uid, session) {
  if (!uid) throw new Error("uid is required");

  const ref = await addDoc(sessionsCol(uid), {
    ...session,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return ref.id;
}

export async function getRecentWorkoutSessions(uid, limitCount = 10) {
  if (!uid) throw new Error("uid is required");

  const q = query(
    sessionsCol(uid),
    orderBy("completedAtMs", "desc"),
    limit(limitCount)
  );

  const snap = await getDocs(q);

  return snap.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));
}