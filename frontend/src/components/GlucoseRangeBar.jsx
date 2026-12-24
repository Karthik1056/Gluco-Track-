export function GlucoseRangeBar({ value, className = '' }) {
  // Visual scale 40..300 mg/dl (values above 300 clamp to far right while label shows true value)
  const min = 40;
  const max = 300;
  const pct = (v) => `${Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))}%`;

  const dotColor =
    value < 70 ? '#e11d48' : value > 180 ? '#d97706' : '#0d9488';

  return (
    <div
      className={`relative h-2 w-24 rounded-full bg-slate-200/80 ${className}`}
      title={`${value} mg/dl (target 70–180)`}
      aria-hidden="true"
    >
      {/* Safe target band 70–180 */}
      <div
        className="absolute inset-y-0 rounded-full bg-emerald-200/90"
        style={{
          left: pct(70),
          width: `calc(${pct(180)} - ${pct(70)})`,
        }}
      />
      {/* Reading marker dot */}
      <span
        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-xs"
        style={{ left: pct(value), backgroundColor: dotColor }}
      />
    </div>
  );
}
