import type { FigureName } from "./figures";

export type Limit = "knees" | "back" | "shoulders";

export type Exercise = {
  name: string;
  muscles: string;
  figure: FigureName;
  cues: [string, string, string];
  /** Smallest sensible weight jump in kg. Leave out for bodyweight moves. */
  step?: number;
  /** Where the weight starts the first time, in kg. An empty Olympic bar is 20. */
  from?: number;
  /**
   * First-ever weight as a share of body weight, for new, some-experience and experienced lifters.
   * Kept on the light side on purpose: the coach raises it quickly when a set feels easy.
   */
  start?: [number, number, number];
  /** Told next to the weight when it isn't obvious what to count */
  weightNote?: string;
  /** Held for time instead of counted */
  timed?: boolean;
  /** Big lifts that get longer rests */
  main?: boolean;
  /** Skipped when someone wants to go easy on this area */
  hardOn?: Limit[];
};

const each = "One dumbbell";

export const exercises = {
  "bench-press": { name: "Bench press", muscles: "Chest, triceps", figure: "benchPress", step: 2.5, start: [0.3, 0.5, 0.7], from: 20, weightNote: "Bar plus plates", main: true, hardOn: ["shoulders"], cues: ["Squeeze your shoulder blades together and keep them on the bench.", "Lower the bar to the middle of your chest.", "Push up until your arms are straight. Use a spotter or safety bars when it gets heavy."] },
  "dumbbell-bench": { name: "Dumbbell bench press", muscles: "Chest, triceps", figure: "dumbbellBench", step: 1, start: [0.12, 0.18, 0.27], weightNote: each, main: true, cues: ["Keep both feet flat on the floor.", "Lower until your elbows are just below the bench.", "Press up and slightly in, without banging the dumbbells."] },
  "incline-press": { name: "Incline dumbbell press", muscles: "Upper chest, shoulders", figure: "inclinePress", step: 1, start: [0.1, 0.15, 0.22], weightNote: each, main: true, hardOn: ["shoulders"], cues: ["Set the bench to about 30 to 45 degrees.", "Lower the dumbbells to the sides of your upper chest.", "Press straight up over your shoulders."] },
  "push-up": { name: "Push-up", muscles: "Chest, triceps", figure: "pushUp", main: true, cues: ["Keep a straight line from head to heels.", "Lower until your chest nearly touches the floor.", "Too hard? Put your hands on a bench or do them on your knees."] },
  "decline-push-up": { name: "Decline push-up", muscles: "Upper chest, shoulders", figure: "declinePushUp", main: true, hardOn: ["shoulders"], cues: ["Put your feet on a sturdy box or chair.", "Squeeze your stomach so your hips don't sag.", "Lower slowly, then push the floor away."] },
  "close-push-up": { name: "Close-hand push-up", muscles: "Triceps, chest", figure: "pushUp", cues: ["Place your hands just under your chest.", "Keep your elbows close to your ribs.", "Too hard? Do them on your knees."] },
  "shoulder-press": { name: "Dumbbell shoulder press", muscles: "Shoulders, triceps", figure: "shoulderPress", step: 1, start: [0.08, 0.13, 0.19], weightNote: each, main: true, hardOn: ["shoulders"], cues: ["Start with the dumbbells at ear height.", "Press up until your arms are straight.", "Keep your ribs down; don't lean back."] },
  "lateral-raise": { name: "Lateral raise", muscles: "Side shoulders", figure: "lateralRaise", step: 1, start: [0.04, 0.06, 0.09], weightNote: each, hardOn: ["shoulders"], cues: ["Go lighter than you think.", "Lift out to the sides until your hands reach shoulder height.", "Lower slowly; don't swing."] },
  "triceps-pushdown": { name: "Triceps pushdown", muscles: "Triceps", figure: "pushdown", step: 2.5, start: [0.15, 0.22, 0.3], weightNote: "Number on the stack", cues: ["Pin your elbows to your sides.", "Push down until your arms are straight.", "Let the handle rise slowly to chest height."] },
  "overhead-triceps": { name: "Overhead triceps extension", muscles: "Triceps", figure: "overheadTriceps", step: 1, start: [0.1, 0.15, 0.21], weightNote: "One dumbbell, both hands", hardOn: ["shoulders"], cues: ["Hold one dumbbell with both hands above your head.", "Lower it behind your head, elbows pointing up.", "Straighten your arms without arching your back."] },
  "bench-dip": { name: "Bench dip", muscles: "Triceps", figure: "benchDip", hardOn: ["shoulders"], cues: ["Hands on the edge of a sturdy bench or chair.", "Lower until your elbows are at about 90 degrees, no deeper.", "Bend your knees to make it easier."] },
  "lat-pulldown": { name: "Lat pulldown", muscles: "Back, biceps", figure: "latPulldown", step: 2.5, start: [0.38, 0.5, 0.68], weightNote: "Number on the stack", main: true, cues: ["Sit tall with your thighs under the pad.", "Pull the bar to your upper chest, elbows down.", "Let it rise slowly until your arms are straight."] },
  "dumbbell-pullover": { name: "Dumbbell pullover", muscles: "Back, chest", figure: "pullover", step: 1, start: [0.12, 0.17, 0.24], weightNote: "One dumbbell, both hands", hardOn: ["shoulders"], cues: ["Hold one dumbbell with both hands over your chest.", "Lower it behind your head with a slight elbow bend.", "Stop when you feel a stretch, then pull back over."] },
  "pull-up": { name: "Pull-up", muscles: "Back, biceps", figure: "pullUp", main: true, cues: ["Grip a bit wider than your shoulders, palms facing away.", "Pull until your chin is over the bar.", "Can't do one yet? Jump up and lower yourself slowly."] },
  "chin-up": { name: "Chin-up", muscles: "Biceps, back", figure: "chinUp", main: true, cues: ["Grip at shoulder width, palms facing you.", "Pull your chest towards the bar.", "Can't do one yet? Jump up and lower yourself slowly."] },
  "cable-row": { name: "Seated cable row", muscles: "Middle back, biceps", figure: "cableRow", step: 2.5, start: [0.33, 0.47, 0.64], weightNote: "Number on the stack", main: true, cues: ["Sit tall with a slight bend in your knees.", "Pull the handle to your stomach.", "Squeeze your shoulder blades, then return slowly."] },
  "barbell-row": { name: "Barbell row", muscles: "Back, biceps", figure: "barbellRow", step: 2.5, start: [0.3, 0.47, 0.68], from: 20, weightNote: "Bar plus plates", main: true, hardOn: ["back"], cues: ["Push your hips back and keep your back flat.", "Pull the bar to your lower ribs.", "Lower it slowly without standing up."] },
  "dumbbell-row": { name: "Dumbbell row", muscles: "Back, biceps", figure: "dumbbellRow", step: 1, start: [0.13, 0.19, 0.28], weightNote: each, main: true, hardOn: ["back"], cues: ["Push your hips back and keep your back flat.", "Pull your elbows up towards the ceiling.", "Pause at the top, then lower slowly."] },
  "face-pull": { name: "Face pull", muscles: "Rear shoulders, upper back", figure: "facePull", step: 2.5, start: [0.12, 0.17, 0.24], weightNote: "Number on the stack", cues: ["Set the cable at face height with a rope.", "Pull towards your eyes, elbows high.", "Keep it light and controlled."] },
  "biceps-curl": { name: "Biceps curl", muscles: "Biceps", figure: "curl", step: 1, start: [0.07, 0.1, 0.15], weightNote: each, cues: ["Keep your elbows by your sides.", "Curl up with your palms facing up.", "Lower slowly; don't swing your body."] },
  "hammer-curl": { name: "Hammer curl", muscles: "Biceps, forearms", figure: "curl", step: 1, start: [0.08, 0.11, 0.16], weightNote: each, cues: ["Palms face each other the whole time.", "Keep your elbows still.", "Lower slowly to a full stretch."] },
  "back-squat": { name: "Barbell squat", muscles: "Thighs, glutes", figure: "backSquat", step: 2.5, start: [0.35, 0.62, 0.92], from: 20, weightNote: "Bar plus plates", main: true, hardOn: ["knees", "back"], cues: ["Rest the bar on your upper back, not your neck.", "Sit down and back, knees in line with your toes.", "Push through your whole foot. Set the safety bars first."] },
  "goblet-squat": { name: "Goblet squat", muscles: "Thighs, glutes", figure: "gobletSquat", step: 1, start: [0.13, 0.21, 0.3], weightNote: "One dumbbell, both hands", main: true, hardOn: ["knees"], cues: ["Hold one dumbbell against your chest.", "Sit down between your knees, chest up.", "Push through your whole foot to stand."] },
  "bodyweight-squat": { name: "Bodyweight squat", muscles: "Thighs, glutes", figure: "bodySquat", main: true, hardOn: ["knees"], cues: ["Feet about shoulder width, toes slightly out.", "Reach forward and sit back as low as is comfortable.", "Take 3 seconds to go down to make it harder."] },
  "leg-press": { name: "Leg press", muscles: "Thighs, glutes", figure: "legPress", step: 5, start: [0.5, 1, 1.5], weightNote: "Plates you added", main: true, hardOn: ["knees"], cues: ["Feet shoulder width on the plate.", "Lower until your knees are at about 90 degrees.", "Push back up, but don't lock your knees hard."] },
  "romanian-deadlift": { name: "Romanian deadlift", muscles: "Hamstrings, glutes", figure: "deadliftBar", step: 2.5, start: [0.35, 0.6, 0.85], from: 20, weightNote: "Bar plus plates", main: true, hardOn: ["back"], cues: ["Push your hips back with a slight knee bend.", "Slide the bar down your legs, back flat.", "Stop when your hamstrings feel tight, then stand up."] },
  "dumbbell-deadlift": { name: "Dumbbell Romanian deadlift", muscles: "Hamstrings, glutes", figure: "deadliftDumbbell", step: 1, start: [0.13, 0.19, 0.27], weightNote: each, main: true, hardOn: ["back"], cues: ["Push your hips back with a slight knee bend.", "Keep the dumbbells close to your legs, back flat.", "Stop when your hamstrings feel tight, then stand up."] },
  "glute-bridge": { name: "Glute bridge", muscles: "Glutes, hamstrings", figure: "gluteBridge", cues: ["Lie down with your feet flat, close to your hips.", "Lift your hips until your body is straight.", "Squeeze for 2 seconds at the top."] },
  "single-leg-bridge": { name: "Single-leg glute bridge", muscles: "Glutes, hamstrings", figure: "singleLegBridge", cues: ["Keep one foot down and hold the other leg up.", "Lift your hips without letting them tilt.", "Do all the reps on one side, then swap."] },
  "hip-thrust": { name: "Barbell hip thrust", muscles: "Glutes, hamstrings", figure: "hipThrust", step: 5, start: [0.35, 0.75, 1.15], from: 20, weightNote: "Bar plus plates", main: true, cues: ["Rest your shoulder blades on the bench and pad the bar.", "Push your hips up until your body is flat.", "Keep your chin tucked; don't arch your back."] },
  "leg-curl": { name: "Lying leg curl", muscles: "Hamstrings", figure: "legCurl", step: 2.5, start: [0.2, 0.3, 0.42], weightNote: "Number on the stack", cues: ["Line your knees up with the machine's hinge.", "Curl your heels towards your body.", "Lower slowly; keep your hips down."] },
  "dumbbell-lunge": { name: "Dumbbell split squat", muscles: "Thighs, glutes", figure: "dumbbellLunge", step: 1, start: [0.07, 0.12, 0.18], weightNote: each, main: true, hardOn: ["knees"], cues: ["Take a long step and keep your feet there.", "Drop straight down until the back knee nearly touches.", "Do all the reps on one side, then swap."] },
  "split-squat": { name: "Split squat", muscles: "Thighs, glutes", figure: "bodyLunge", main: true, hardOn: ["knees"], cues: ["Take a long step and keep your feet there.", "Drop straight down until the back knee nearly touches.", "Do all the reps on one side, then swap."] },
  "calf-raise": { name: "Standing calf raise", muscles: "Calves", figure: "calfRaise", step: 1, start: [0, 0.1, 0.16], weightNote: "Any extra weight, or leave it empty", cues: ["Stand on the balls of your feet.", "Rise as high as you can and pause.", "Lower slowly until you feel a stretch."] },
  plank: { name: "Plank", muscles: "Abs", figure: "plank", timed: true, cues: ["Elbows under your shoulders.", "Squeeze your stomach and glutes.", "Stop when your hips start to sag."] },
  "hanging-leg-raise": { name: "Hanging leg raise", muscles: "Lower abs", figure: "hangingLegRaise", hardOn: ["shoulders", "back"], cues: ["Hang from the bar without swinging.", "Lift your legs to hip height.", "Too hard? Bend your knees."] },
  "reverse-crunch": { name: "Reverse crunch", muscles: "Lower abs", figure: "reverseCrunch", cues: ["Lie down with your knees bent.", "Pull your knees in and lift your hips off the floor.", "Lower slowly without arching your back."] },
  superman: { name: "Superman hold", muscles: "Lower back, glutes", figure: "superman", hardOn: ["back", "shoulders"], cues: ["Lie face down with your arms out in front.", "Lift your arms, chest and legs together.", "Pause for 2 seconds, then lower."] },
} satisfies Record<string, Exercise>;

export type ExerciseId = keyof typeof exercises;

export const getExercise = (id: ExerciseId): Exercise => exercises[id];
