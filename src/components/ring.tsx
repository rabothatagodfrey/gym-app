/** A progress ring. value goes from 0 to 1. */
export function Ring({ value, size, stroke, track = "#3d3d3d", color = "var(--primary)", smooth = false }: {
  value: number;
  size: number;
  stroke: number;
  track?: string;
  color?: string;
  /** Glide between values, for the countdown */
  smooth?: boolean;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const filled = Math.min(1, Math.max(0, value)) * length;
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={c} cy={c} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      {filled > 0 && (
        <circle
          cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${filled} ${length}`} transform={`rotate(-90 ${c} ${c})`}
          className={smooth ? "transition-[stroke-dasharray] duration-1000 ease-linear motion-reduce:transition-none" : undefined}
        />
      )}
    </svg>
  );
}
