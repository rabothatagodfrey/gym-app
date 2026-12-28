/**
 * Exercise demos: a small stick figure that moves between two poses.
 * A pose only says where the hips, hands and feet are; elbows and knees are worked out,
 * so arms and legs keep their length all the way through the movement.
 * Drawing area is 240 wide and 210 high, with the floor at y = 200.
 */
export type Point = [number, number];

export type Pose = {
  hip: Point;
  /** Torso lean in degrees: 0 is upright, 90 is lying with the head to the right, -90 to the left */
  lean: number;
  hand: Point;
  foot: Point;
  /** The far leg, when it does something different */
  foot2?: Point;
  /** Where the toes are, when the heel lifts */
  toe?: Point;
};

export type Prop =
  | { type: "rect"; x: number; y: number; w: number; h: number; angle?: number }
  | { type: "line"; from: Point; to: Point };

export type Figure = {
  view: "side" | "front";
  start: Pose;
  end: Pose;
  /** Which way elbows and knees bend: 1 or -1 */
  elbow: 1 | -1;
  knee: 1 | -1;
  /** Hands travel with the shoulders instead of between two fixed points */
  handsFollow?: boolean;
  /** Hands swing around the shoulder with straight arms */
  handsArc?: boolean;
  /** Feet swing around this point */
  footArc?: Point;
  /** What is lifted, and where it is held */
  load?: "barbell" | "dumbbell" | "handle";
  loadAt?: "hand" | "back" | "hip";
  /** A cable runs from here to the hands */
  cable?: Point;
  /** A leg press plate follows the feet */
  footplate?: boolean;
  props?: Prop[];
  /** Body parts to highlight */
  works: ("torso" | "arms" | "thighs" | "shins")[];
};

export const TORSO = 52;
export const ARM = 28;
export const LEG = 42;
export const FLOOR = 200;

export function shoulderOf(hip: Point, lean: number): Point {
  const a = (lean * Math.PI) / 180;
  return [hip[0] + TORSO * Math.sin(a), hip[1] - TORSO * Math.cos(a)];
}

/** Finds the middle joint of a two-part limb, and pulls the end in if it's out of reach. */
export function bend(from: Point, to: Point, part: number, side: number): { joint: Point; end: Point } {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dist = Math.hypot(dx, dy) || 0.001;
  const reach = Math.min(dist, part * 2 - 0.01);
  const ux = dx / dist;
  const uy = dy / dist;
  const out = Math.sqrt(part * part - (reach / 2) ** 2) * side;
  return {
    joint: [from[0] + (ux * reach) / 2 - uy * out, from[1] + (uy * reach) / 2 + ux * out],
    end: [from[0] + ux * reach, from[1] + uy * reach],
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** Moves from a to b around a centre, rather than in a straight line. */
function swing(centre: Point, a: Point, b: Point, t: number): Point {
  const angle = (p: Point) => Math.atan2(p[1] - centre[1], p[0] - centre[0]);
  let turn = angle(b) - angle(a);
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  const at = angle(a) + turn * t;
  const r = mix(Math.hypot(a[0] - centre[0], a[1] - centre[1]), Math.hypot(b[0] - centre[0], b[1] - centre[1]), t);
  return [centre[0] + r * Math.cos(at), centre[1] + r * Math.sin(at)];
}

export function poseAt(f: Figure, t: number): Pose {
  const { start: a, end: b } = f;
  const hip = mixPoint(a.hip, b.hip, t);
  const lean = mix(a.lean, b.lean, t);
  let hand = mixPoint(a.hand, b.hand, t);
  if (f.handsFollow) {
    const fromA = shoulderOf(a.hip, a.lean);
    const fromB = shoulderOf(b.hip, b.lean);
    const now = shoulderOf(hip, lean);
    const offset = mixPoint([a.hand[0] - fromA[0], a.hand[1] - fromA[1]], [b.hand[0] - fromB[0], b.hand[1] - fromB[1]], t);
    hand = [now[0] + offset[0], now[1] + offset[1]];
  }
  if (f.handsArc) {
    const now = shoulderOf(hip, lean);
    hand = swing(f.view === "front" ? [15, now[1] + 3] : now, a.hand, b.hand, t);
  }
  return {
    hip,
    lean,
    hand,
    foot: f.footArc ? swing(f.footArc, a.foot, b.foot, t) : mixPoint(a.foot, b.foot, t),
    foot2: a.foot2 && b.foot2 ? mixPoint(a.foot2, b.foot2, t) : undefined,
    toe: a.toe && b.toe ? mixPoint(a.toe, b.toe, t) : undefined,
  };
}

/** A straight body from the feet to a shoulder height, for push-ups and planks. */
function straightBody(foot: Point, shoulderY: number, hand: Point): Pose {
  const length = LEG * 2 + TORSO - 0.5;
  const dy = shoulderY - foot[1];
  const dx = Math.sqrt(length * length - dy * dy);
  const k = (LEG * 2 - 0.5) / length;
  return {
    hip: [foot[0] + dx * k, foot[1] + dy * k],
    lean: (Math.atan2(dx, -dy) * 180) / Math.PI,
    hand,
    foot,
    toe: [foot[0] + 2, foot[1] + 9],
  };
}

const bench: Prop[] = [
  { type: "rect", x: 52, y: 148, w: 92, h: 8 },
  { type: "rect", x: 62, y: 156, w: 6, h: 44 },
  { type: "rect", x: 128, y: 156, w: 6, h: 44 },
];
const lying = { hip: [130, 140] as Point, lean: -90, foot: [166, 194] as Point };
const stand = { hip: [118, 110.5] as Point, lean: 0, foot: [118, 194] as Point };
const hinge = { hip: [95, 118] as Point, lean: 65, foot: [112, 194] as Point };

export const figures = {
  benchPress: {
    view: "side", elbow: 1, knee: -1, load: "barbell", works: ["torso", "arms"], props: bench,
    start: { ...lying, hand: [82, 86] }, end: { ...lying, hand: [96, 121] },
  },
  dumbbellBench: {
    view: "side", elbow: 1, knee: -1, load: "dumbbell", works: ["torso", "arms"], props: bench,
    start: { ...lying, hand: [82, 86] }, end: { ...lying, hand: [98, 124] },
  },
  pullover: {
    view: "side", handsArc: true, elbow: -1, knee: -1, load: "dumbbell", works: ["torso", "arms"], props: bench,
    start: { ...lying, hand: [80, 87] }, end: { ...lying, hand: [28, 122] },
  },
  inclinePress: {
    view: "side", elbow: 1, knee: -1, load: "dumbbell", works: ["torso", "arms"],
    props: [
      { type: "rect", x: 71, y: 126, w: 70, h: 8, angle: 41 },
      { type: "rect", x: 118, y: 158, w: 34, h: 8 },
      { type: "rect", x: 126, y: 166, w: 6, h: 34 },
    ],
    start: { hip: [134, 148], lean: -48, foot: [172, 194], hand: [102, 60] },
    end: { hip: [134, 148], lean: -48, foot: [172, 194], hand: [116, 100] },
  },
  pushUp: {
    view: "side", elbow: 1, knee: -1, works: ["torso", "arms"],
    start: straightBody([46, 190], 143, [174, 196]), end: straightBody([46, 190], 178, [174, 196]),
  },
  declinePushUp: {
    view: "side", elbow: 1, knee: -1, works: ["torso", "arms"],
    props: [{ type: "rect", x: 26, y: 162, w: 42, h: 38 }],
    start: straightBody([46, 151], 143, [182, 196]), end: straightBody([46, 151], 178, [182, 196]),
  },
  shoulderPress: {
    view: "front", elbow: 1, knee: -1, load: "dumbbell", works: ["arms"],
    start: { ...stand, foot: [12, 194], hand: [30, 54] }, end: { ...stand, foot: [12, 194], hand: [20, 8] },
  },
  lateralRaise: {
    view: "front", elbow: 1, handsArc: true, knee: -1, load: "dumbbell", works: ["arms"],
    start: { ...stand, foot: [12, 194], hand: [21, 116] }, end: { ...stand, foot: [12, 194], hand: [70, 62] },
  },
  pushdown: {
    view: "side", elbow: 1, knee: -1, load: "handle", cable: [158, 12], works: ["arms"],
    props: [{ type: "line", from: [170, 200], to: [170, 8] }, { type: "line", from: [170, 10], to: [154, 10] }],
    start: { ...stand, hand: [143, 76] }, end: { ...stand, hand: [126, 114] },
  },
  overheadTriceps: {
    view: "side", elbow: -1, knee: -1, load: "dumbbell", works: ["arms"],
    start: { ...stand, hand: [98, 42] }, end: { ...stand, hand: [122, 6] },
  },
  benchDip: {
    view: "side", elbow: 1, knee: -1, works: ["arms"],
    props: [{ type: "rect", x: 44, y: 150, w: 50, h: 10 }, { type: "rect", x: 52, y: 160, w: 6, h: 40 }, { type: "rect", x: 80, y: 160, w: 6, h: 40 }],
    start: { hip: [112, 145], lean: -10, foot: [180, 192], hand: [88, 147] },
    end: { hip: [112, 172], lean: -6, foot: [180, 192], hand: [88, 147] },
  },
  latPulldown: {
    view: "side", elbow: 1, knee: -1, load: "handle", cable: [140, 6], works: ["torso", "arms"],
    props: [{ type: "line", from: [186, 200], to: [186, 6] }, { type: "line", from: [186, 6], to: [140, 6] }, { type: "rect", x: 82, y: 142, w: 44, h: 8 }, { type: "rect", x: 100, y: 150, w: 6, h: 50 }],
    start: { hip: [104, 134], lean: 0, foot: [142, 194], hand: [132, 34] },
    end: { hip: [104, 134], lean: -10, foot: [142, 194], hand: [124, 84] },
  },
  pullUp: {
    view: "front", elbow: 1, knee: -1, works: ["torso", "arms"],
    props: [{ type: "line", from: [50, 16], to: [190, 16] }],
    start: { hip: [120, 120], lean: 0, foot: [10, 190], hand: [38, 16] },
    end: { hip: [120, 88], lean: 0, foot: [10, 160], hand: [38, 16] },
  },
  chinUp: {
    view: "front", elbow: 1, knee: -1, works: ["torso", "arms"],
    props: [{ type: "line", from: [50, 16], to: [190, 16] }],
    start: { hip: [120, 121], lean: 0, foot: [10, 191], hand: [20, 16] },
    end: { hip: [120, 88], lean: 0, foot: [10, 160], hand: [20, 16] },
  },
  cableRow: {
    view: "side", elbow: 1, knee: -1, load: "handle", cable: [214, 116], works: ["torso", "arms"],
    props: [{ type: "line", from: [214, 200], to: [214, 70] }, { type: "rect", x: 62, y: 158, w: 60, h: 8 }, { type: "rect", x: 88, y: 166, w: 6, h: 34 }],
    start: { hip: [92, 149], lean: 10, foot: [166, 172], hand: [154, 112] },
    end: { hip: [92, 149], lean: -4, foot: [166, 172], hand: [112, 124] },
  },
  barbellRow: {
    view: "side", elbow: 1, knee: -1, load: "barbell", works: ["torso", "arms"],
    start: { ...hinge, hand: [142, 150] }, end: { ...hinge, hand: [124, 122] },
  },
  dumbbellRow: {
    view: "side", elbow: 1, knee: -1, load: "dumbbell", works: ["torso", "arms"],
    start: { ...hinge, hand: [142, 150] }, end: { ...hinge, hand: [120, 118] },
  },
  facePull: {
    view: "side", elbow: 1, knee: -1, load: "handle", cable: [212, 50], works: ["torso", "arms"],
    props: [{ type: "line", from: [212, 200], to: [212, 30] }],
    start: { ...stand, hand: [171, 56] }, end: { ...stand, lean: -4, hand: [140, 46] },
  },
  curl: {
    view: "side", elbow: 1, knee: -1, load: "dumbbell", works: ["arms"],
    start: { ...stand, hand: [124, 114] }, end: { ...stand, hand: [139, 68] },
  },
  backSquat: {
    view: "side", handsFollow: true, elbow: 1, knee: -1, load: "barbell", loadAt: "back", works: ["thighs"],
    start: { hip: [116, 110.6], lean: 6, foot: [118, 194], hand: [130, 70] },
    end: { hip: [84, 154], lean: 36, foot: [118, 194], hand: [126, 122] },
  },
  gobletSquat: {
    view: "side", handsFollow: true, elbow: 1, knee: -1, load: "dumbbell", works: ["thighs"],
    start: { hip: [116, 110.6], lean: 2, foot: [118, 194], hand: [138, 74] },
    end: { hip: [86, 156], lean: 24, foot: [118, 194], hand: [128, 120] },
  },
  bodySquat: {
    view: "side", handsFollow: true, elbow: 1, knee: -1, works: ["thighs"],
    start: { hip: [116, 110.6], lean: 2, foot: [118, 194], hand: [168, 70] },
    end: { hip: [84, 156], lean: 32, foot: [118, 194], hand: [162, 112] },
  },
  legPress: {
    view: "side", elbow: 1, knee: -1, footplate: true, works: ["thighs"],
    props: [{ type: "rect", x: 34, y: 134, w: 66, h: 9, angle: 50 }, { type: "rect", x: 68, y: 162, w: 40, h: 9 }, { type: "rect", x: 84, y: 171, w: 8, h: 29 }],
    start: { hip: [90, 150], lean: -40, foot: [158, 104], hand: [92, 146] },
    end: { hip: [90, 150], lean: -40, foot: [126, 124], hand: [92, 146] },
  },
  deadliftBar: {
    view: "side", handsFollow: true, elbow: 1, knee: -1, load: "barbell", works: ["thighs", "torso"],
    start: { hip: [116, 110.6], lean: 2, foot: [118, 194], hand: [126, 114] },
    end: { hip: [92, 118], lean: 74, foot: [118, 194], hand: [136, 158] },
  },
  deadliftDumbbell: {
    view: "side", handsFollow: true, elbow: 1, knee: -1, load: "dumbbell", works: ["thighs", "torso"],
    start: { hip: [116, 110.6], lean: 2, foot: [118, 194], hand: [126, 114] },
    end: { hip: [92, 118], lean: 74, foot: [118, 194], hand: [136, 158] },
  },
  gluteBridge: {
    view: "side", elbow: -1, knee: -1, works: ["thighs"],
    start: { hip: [122, 188], lean: -90, foot: [160, 194], hand: [118, 194] },
    end: { hip: [114, 158], lean: -122, foot: [160, 194], hand: [118, 194] },
  },
  singleLegBridge: {
    view: "side", elbow: -1, knee: -1, works: ["thighs"],
    start: { hip: [122, 188], lean: -90, foot: [160, 194], foot2: [190, 142], hand: [118, 194] },
    end: { hip: [114, 158], lean: -122, foot: [160, 194], foot2: [184, 114], hand: [118, 194] },
  },
  hipThrust: {
    view: "side", elbow: -1, knee: -1, load: "barbell", loadAt: "hip", works: ["thighs"],
    props: [{ type: "rect", x: 34, y: 148, w: 42, h: 10 }, { type: "rect", x: 42, y: 158, w: 6, h: 42 }, { type: "rect", x: 62, y: 158, w: 6, h: 42 }],
    start: { hip: [112, 176], lean: -46, foot: [164, 194], hand: [110, 162] },
    end: { hip: [126, 141], lean: -88, foot: [164, 194], hand: [122, 126] },
  },
  legCurl: {
    view: "side", elbow: 1, knee: -1, footArc: [70, 140], works: ["thighs"],
    props: [{ type: "rect", x: 68, y: 148, w: 116, h: 8 }, { type: "rect", x: 84, y: 156, w: 6, h: 44 }, { type: "rect", x: 162, y: 156, w: 6, h: 44 }],
    start: { hip: [112, 140], lean: 90, foot: [29, 141], hand: [182, 172] },
    end: { hip: [112, 140], lean: 90, foot: [76, 99], hand: [182, 172] },
  },
  dumbbellLunge: {
    view: "side", elbow: 1, knee: -1, load: "dumbbell", works: ["thighs"],
    start: { hip: [112, 121], lean: 0, foot: [148, 194], foot2: [76, 190], hand: [114, 124] },
    end: { hip: [112, 156], lean: 0, foot: [148, 194], foot2: [68, 188], hand: [114, 159] },
  },
  bodyLunge: {
    view: "side", elbow: 1, knee: -1, works: ["thighs"],
    start: { hip: [112, 121], lean: 0, foot: [148, 194], foot2: [76, 190], hand: [122, 112] },
    end: { hip: [112, 156], lean: 0, foot: [148, 194], foot2: [68, 188], hand: [122, 147] },
  },
  calfRaise: {
    view: "side", elbow: 1, knee: -1, works: ["shins"],
    start: { hip: [118, 110.5], lean: 0, foot: [118, 194], toe: [134, 197], hand: [120, 114] },
    end: { hip: [122, 98.5], lean: 0, foot: [122, 182], toe: [134, 197], hand: [124, 102] },
  },
  plank: {
    view: "side", elbow: 1, knee: -1, works: ["torso"],
    start: straightBody([40, 190], 166, [201, 194]), end: straightBody([40, 190], 168, [201, 194]),
  },
  hangingLegRaise: {
    view: "side", footArc: [118, 118], elbow: 1, knee: -1, works: ["torso"],
    props: [{ type: "line", from: [70, 12], to: [170, 12] }],
    start: { hip: [120, 118], lean: 0, foot: [112, 188], hand: [120, 12] },
    end: { hip: [116, 118], lean: -6, foot: [194, 104], hand: [120, 12] },
  },
  reverseCrunch: {
    view: "side", elbow: -1, knee: -1, works: ["torso"],
    start: { hip: [122, 188], lean: -90, foot: [172, 148], hand: [118, 194] },
    end: { hip: [112, 166], lean: -114, foot: [104, 104], hand: [116, 194] },
  },
  superman: {
    view: "side", elbow: -1, knee: 1, works: ["torso", "thighs"],
    start: { hip: [108, 190], lean: 90, foot: [25, 192], hand: [215, 192] },
    end: { hip: [108, 190], lean: 72, foot: [29, 164], hand: [210, 152] },
  },
} satisfies Record<string, Figure>;

export type FigureName = keyof typeof figures;

/** The highest point a demo reaches, so low exercises don't leave an empty gap above them. */
export function topOf(f: Figure) {
  const ys = [0, 0.5, 1].flatMap((t) => {
    const p = poseAt(f, t);
    const lift = f.load === "barbell" ? 21 : 12;
    return [shoulderOf(p.hip, p.lean)[1] - 34, p.hand[1] - lift, p.foot[1] - 10, (p.foot2?.[1] ?? 200) - 10];
  });
  for (const p of f.props ?? []) ys.push(p.type === "line" ? Math.min(p.from[1], p.to[1]) - 5 : p.y);
  if (f.cable) ys.push(f.cable[1] - 5);
  return Math.max(-14, Math.min(110, ...ys) - 8);
}
