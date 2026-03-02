import clsx from "clsx";

interface Props {
  label: string;
  current: number;
  target: number;
  unit?: string;
}

export default function GraduationProgress({ label, current, target, unit = "DCC" }: Props) {
  const pct = Math.min(100, (current / target) * 100);

  return (
    <div className="rounded-lg border border-dcc-border bg-dcc-dark p-3">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-dcc-muted">{label}</span>
        <span className="text-dcc-text">
          {current.toLocaleString()} / {target.toLocaleString()} {unit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-dcc-border">
        <div
          className={clsx(
            "h-full rounded-full transition-all duration-700",
            pct >= 100 ? "bg-dcc-green" : "bg-dcc-primary"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1 text-right text-xs text-dcc-muted">{pct.toFixed(1)}%</p>
    </div>
  );
}
