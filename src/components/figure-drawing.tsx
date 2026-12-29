import { ARM, bend, FLOOR, LEG, poseAt, shoulderOf, topOf, type Figure, type Point, type Prop } from "@/lib/figures";

const BODY = "#ececec";
const FAR = "#8a8a8a";
const KIT = "#5a5a5a";
const STEEL = "#8a8a8a";
/** The panel behind the figure. Limbs that cross the body get an outline in this colour. */
const STAGE = "#161616";
const WORK = "#ffd400";

function Limb({ points, color, width }: { points: Point[]; color: string; width: number }) {
  return (
    <polyline
      points={points.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Kit({ prop }: { prop: Prop }) {
  if (prop.type === "line")
    return <line x1={prop.from[0]} y1={prop.from[1]} x2={prop.to[0]} y2={prop.to[1]} stroke={STEEL} strokeWidth={5} strokeLinecap="round" />;
  const { x, y, w, h, angle } = prop;
  return <rect x={x} y={y} width={w} height={h} rx={3} fill={KIT} transform={angle ? `rotate(${angle} ${x + w / 2} ${y + h / 2})` : undefined} />;
}

/** A plate seen from the side, or a dumbbell. */
function Load({ at, kind, view }: { at: Point; kind: "barbell" | "dumbbell" | "handle"; view: "side" | "front" }) {
  const [x, y] = at;
  if (kind === "barbell")
    return (
      <g>
        <circle cx={x} cy={y} r={19} fill={WORK} stroke={BODY} strokeWidth={2} />
        <circle cx={x} cy={y} r={11} fill="none" stroke={STAGE} strokeOpacity={0.35} strokeWidth={2} />
        <circle cx={x} cy={y} r={4} fill={STAGE} stroke={BODY} strokeWidth={1.5} />
      </g>
    );
  if (kind === "handle") return <circle cx={x} cy={y} r={5} fill={STEEL} />;
  if (view === "front")
    return (
      <g>
        <line x1={x - 10} y1={y} x2={x + 10} y2={y} stroke={STEEL} strokeWidth={4} />
        <rect x={x - 14} y={y - 8} width={8} height={16} rx={2} fill={WORK} stroke={BODY} strokeWidth={1.5} />
        <rect x={x + 6} y={y - 8} width={8} height={16} rx={2} fill={WORK} stroke={BODY} strokeWidth={1.5} />
      </g>
    );
  return (
    <g>
      <circle cx={x} cy={y} r={10} fill={WORK} stroke={BODY} strokeWidth={2} />
      <circle cx={x} cy={y} r={3} fill={STAGE} />
    </g>
  );
}

export function FigureDrawing({ figure: f, t, label }: { figure: Figure; t: number; label: string }) {
  const pose = poseAt(f, t);
  const shoulder = shoulderOf(pose.hip, pose.lean);
  const a = (pose.lean * Math.PI) / 180;
  const head: Point = [shoulder[0] + 21 * Math.sin(a), Math.min(shoulder[1] - 21 * Math.cos(a), FLOOR - 11)];
  const part = (name: Figure["works"][number]) => (f.works.includes(name) ? WORK : BODY);

  let body;
  if (f.view === "front") {
    const sides = [1, -1].map((side) => {
      const s: Point = [shoulder[0] + 15 * side, shoulder[1] + 3];
      const h: Point = [pose.hip[0] + 8 * side, pose.hip[1]];
      const arm = bend(s, [120 + pose.hand[0] * side, pose.hand[1]], ARM, f.elbow * side);
      const leg = bend(h, [120 + pose.foot[0] * side, pose.foot[1]], LEG, f.knee * side);
      return { side, s, h, arm, leg };
    });
    body = (
      <>
        {sides.map(({ side, h, leg }) => (
          <g key={side}>
            <Limb points={[h, leg.joint, leg.end]} color={BODY} width={12} />
            <Limb points={[leg.end, [leg.end[0] + 6 * side, leg.end[1] + 3]]} color={BODY} width={8} />
          </g>
        ))}
        <path
          d={`M${shoulder[0] - 15},${shoulder[1] + 3} L${shoulder[0] + 15},${shoulder[1] + 3} L${pose.hip[0] + 8},${pose.hip[1]} L${pose.hip[0] - 8},${pose.hip[1]} Z`}
          fill={part("torso")} stroke={part("torso")} strokeWidth={12} strokeLinejoin="round"
        />
        <circle cx={head[0]} cy={head[1]} r={11} fill={BODY} />
        {sides.map(({ side, s, arm }) => (
          <g key={side}>
            <Limb points={[s, arm.joint, arm.end]} color={part("arms")} width={10} />
            {f.load && <Load at={arm.end} kind={f.load} view="front" />}
          </g>
        ))}
      </>
    );
  } else {
    const arm = bend(shoulder, pose.hand, ARM, f.elbow);
    const leg = bend(pose.hip, pose.foot, LEG, f.knee);
    const toe: Point = pose.toe ?? [leg.end[0] + 13, leg.end[1] + 3];
    const far = pose.foot2 && bend(pose.hip, pose.foot2, LEG, f.knee);
    const loadAt: Point =
      f.loadAt === "back"
        ? [shoulder[0] - 7 * Math.cos(a) + 5 * Math.sin(a), shoulder[1] - 7 * Math.sin(a) - 5 * Math.cos(a)]
        : f.loadAt === "hip"
          ? [pose.hip[0] - 2, pose.hip[1] - 15]
          : arm.end;
    const load = f.load && <Load at={loadAt} kind={f.load} view="side" />;
    body = (
      <>
        {f.loadAt === "back" && load}
        {far && (
          <g>
            <Limb points={[pose.hip, far.joint, far.end]} color={FAR} width={11} />
            <Limb points={[far.end, [far.end[0] + 11, far.end[1] + 6]]} color={FAR} width={7} />
          </g>
        )}
        {f.cable && <line x1={f.cable[0]} y1={f.cable[1]} x2={arm.end[0]} y2={arm.end[1]} stroke={STEEL} strokeWidth={2} />}
        <Limb points={[leg.joint, leg.end]} color={part("shins")} width={12} />
        <Limb points={[leg.end, toe]} color={BODY} width={8} />
        {f.footplate && <line x1={leg.end[0] - 4} y1={leg.end[1] - 30} x2={leg.end[0] + 34} y2={leg.end[1] + 32} stroke={STEEL} strokeWidth={7} strokeLinecap="round" />}
        <Limb points={[pose.hip, leg.joint]} color={part("thighs")} width={14} />
        <Limb points={[pose.hip, shoulder]} color={part("torso")} width={17} />
        <circle cx={head[0]} cy={head[1]} r={11} fill={BODY} />
        {f.loadAt === "hip" && load}
        <Limb points={[shoulder, arm.joint, arm.end]} color={STAGE} width={13} />
        <Limb points={[shoulder, arm.joint, arm.end]} color={part("arms")} width={9.5} />
        {(!f.loadAt || f.loadAt === "hand") && load}
      </>
    );
  }

  return (
    <svg viewBox={`0 ${topOf(f)} 240 ${208 - topOf(f)}`} role="img" aria-label={label} className="block h-full w-full">
      <line x1={8} x2={232} y1={FLOOR + 2} y2={FLOOR + 2} stroke="#4a4a4a" strokeWidth={3} strokeLinecap="round" />
      {f.props?.map((p, i) => <Kit key={i} prop={p} />)}
      {body}
    </svg>
  );
}
