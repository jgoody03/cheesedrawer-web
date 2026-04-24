export const NORTHLINE_PLAN_ID = "northline-hybrid-v1";

export const NORTHLINE_HYBRID_PLAN = {
  planId: NORTHLINE_PLAN_ID,
  title: "Northline Hybrid Performance",
  description: "Strength, golf performance, conditioning, and recovery.",
  version: 1,
  isActive: true,
  days: {
    monday: {
      title: "Back + Biceps + Triceps",
      focus: "Pull strength and arms",
      exercises: [
        { id: "lat-pulldown", name: "Lat Pulldown", targetSets: 4, targetReps: "10-12", restSeconds: 75, notes: "Controlled pull. Full stretch." },
        { id: "seated-cable-row", name: "Seated Cable Row", targetSets: 4, targetReps: "10", restSeconds: 75, notes: "Squeeze shoulder blades." },
        { id: "dumbbell-curl", name: "Dumbbell Curl", targetSets: 3, targetReps: "10-12", restSeconds: 60, notes: "No swinging." },
        { id: "rope-triceps-pushdown", name: "Rope Triceps Pushdown", targetSets: 3, targetReps: "12", restSeconds: 60, notes: "Lock out clean." },
        { id: "hammer-curl", name: "Hammer Curl", targetSets: 3, targetReps: "10", restSeconds: 60, notes: "Neutral grip." },
        { id: "dead-hang", name: "Assisted Pull-ups or Dead Hang", targetSets: 3, targetReps: "Max quality", restSeconds: 75, notes: "Grip + back control." },
      ],
    },
    tuesday: {
      title: "Chest + Shoulders",
      focus: "Push strength",
      exercises: [
        { id: "machine-chest-press", name: "Bench Press or Machine Chest Press", targetSets: 4, targetReps: "8-10", restSeconds: 90, notes: "Strong controlled reps." },
        { id: "incline-db-press", name: "Incline Dumbbell Press", targetSets: 3, targetReps: "10", restSeconds: 75, notes: "Don’t rush the lowering." },
        { id: "shoulder-press", name: "Shoulder Press", targetSets: 3, targetReps: "8-10", restSeconds: 75, notes: "Brace core." },
        { id: "lateral-raise", name: "Lateral Raise", targetSets: 3, targetReps: "12-15", restSeconds: 45, notes: "Light and clean." },
        { id: "pushups", name: "Push-ups", targetSets: 3, targetReps: "Max quality", restSeconds: 60, notes: "Stop before form breaks." },
        { id: "plank", name: "Plank", targetSets: 3, targetReps: "45 sec", restSeconds: 45, notes: "Stay tight." },
      ],
    },
    wednesday: {
      title: "Legs + Core",
      focus: "Base strength",
      exercises: [
        { id: "leg-press", name: "Squat or Leg Press", targetSets: 4, targetReps: "8-10", restSeconds: 90, notes: "Full control." },
        { id: "romanian-deadlift", name: "Romanian Deadlift", targetSets: 3, targetReps: "10", restSeconds: 90, notes: "Hips back. Flat back." },
        { id: "walking-lunges", name: "Walking Lunges", targetSets: 3, targetReps: "10 each leg", restSeconds: 75, notes: "Smooth steps." },
        { id: "leg-curl", name: "Leg Curl", targetSets: 3, targetReps: "12", restSeconds: 60, notes: "Control the negative." },
        { id: "calf-raises", name: "Calf Raises", targetSets: 4, targetReps: "15", restSeconds: 45, notes: "Pause at top." },
        { id: "hanging-knee-raise", name: "Hanging Knee Raise", targetSets: 3, targetReps: "12", restSeconds: 60, notes: "No swinging." },
      ],
    },
    thursday: {
      title: "Mobility + Cardio",
      focus: "Move better",
      exercises: [
        { id: "cardio-base", name: "Treadmill Walk or Bike", targetSets: 1, targetReps: "25-35 min", restSeconds: 0, notes: "Easy/moderate pace." },
        { id: "hip-mobility", name: "Hip Mobility Flow", targetSets: 1, targetReps: "10 min", restSeconds: 0, notes: "Slow and useful." },
        { id: "shoulder-mobility", name: "Shoulder Mobility", targetSets: 1, targetReps: "10 min", restSeconds: 0, notes: "Golf-friendly movement." },
        { id: "core-rotation", name: "Core Rotation Work", targetSets: 3, targetReps: "Rounds", restSeconds: 45, notes: "Controlled rotation." },
        { id: "stretch", name: "Stretch", targetSets: 1, targetReps: "8-10 min", restSeconds: 0, notes: "Don’t skip it." },
      ],
    },
    friday: {
      title: "Upper Body Power + Core",
      focus: "Strong and athletic",
      exercises: [
        { id: "pullup-or-pulldown", name: "Pull-ups or Lat Pulldown", targetSets: 4, targetReps: "8-10", restSeconds: 90, notes: "Powerful pull." },
        { id: "db-bench", name: "Dumbbell Bench Press", targetSets: 4, targetReps: "8-10", restSeconds: 90, notes: "Stable shoulders." },
        { id: "cable-row", name: "Cable Row", targetSets: 3, targetReps: "10", restSeconds: 75, notes: "Squeeze and hold." },
        { id: "face-pull", name: "Face Pull", targetSets: 3, targetReps: "15", restSeconds: 45, notes: "Great for shoulders." },
        { id: "triceps-dips", name: "Triceps Dips or Pushdown", targetSets: 3, targetReps: "12", restSeconds: 60, notes: "Clean lockout." },
        { id: "russian-twists", name: "Russian Twists", targetSets: 3, targetReps: "20", restSeconds: 45, notes: "Controlled, not sloppy." },
      ],
    },
    saturday: {
      title: "Golf / Conditioning",
      focus: "Athletic day",
      exercises: [
        { id: "range-session", name: "Range Session or Round", targetSets: 1, targetReps: "Optional", restSeconds: 0, notes: "Track what felt good." },
        { id: "walk", name: "Walk", targetSets: 1, targetReps: "30+ min", restSeconds: 0, notes: "Easy conditioning." },
        { id: "rotational-core", name: "Rotational Core", targetSets: 3, targetReps: "Rounds", restSeconds: 45, notes: "Golf power." },
        { id: "light-stretch", name: "Light Stretch", targetSets: 1, targetReps: "8-10 min", restSeconds: 0, notes: "Keep the body loose." },
      ],
    },
    sunday: {
      title: "Recovery",
      focus: "Reset",
      exercises: [
        { id: "easy-walk", name: "Easy Walk", targetSets: 1, targetReps: "15-30 min", restSeconds: 0, notes: "Recovery pace." },
        { id: "stretch-recovery", name: "Stretch", targetSets: 1, targetReps: "10 min", restSeconds: 0, notes: "No hero stuff." },
        { id: "hydrate", name: "Hydrate", targetSets: 1, targetReps: "All day", restSeconds: 0, notes: "Basic but undefeated." },
        { id: "prep-monday", name: "Prep for Monday", targetSets: 1, targetReps: "5 min", restSeconds: 0, notes: "Set the tone." },
      ],
    },
  },
};