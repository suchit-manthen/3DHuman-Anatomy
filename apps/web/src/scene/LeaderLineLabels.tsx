export interface LeaderPin {
  organId: string;
  label: string;
  anchorX: number;
  anchorY: number;
  tagX: number;
  tagY: number;
  side: "left" | "right";
  color: string;
}

interface Props {
  pins: LeaderPin[];
  onSelect: (organId: string) => void;
}

export function LeaderLineLabels({ pins, onSelect }: Props) {
  if (!pins.length) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="h-full w-full">
        {pins.map((p) => {
          const elbowX = p.side === "right" ? p.tagX - 14 : p.tagX + 14;
          return (
            <g key={p.organId}>
              <polyline
                points={`${p.anchorX},${p.anchorY} ${elbowX},${p.tagY} ${p.tagX},${p.tagY}`}
                fill="none"
                stroke="var(--surface-panel)"
                strokeWidth={3.2}
                opacity={0.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={`${p.anchorX},${p.anchorY} ${elbowX},${p.tagY} ${p.tagX},${p.tagY}`}
                fill="none"
                stroke={p.color}
                strokeWidth={1.6}
                opacity={0.92}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={p.anchorX} cy={p.anchorY} r={4.4} fill={p.color} stroke="var(--surface-panel)" strokeWidth={1.8} />
            </g>
          );
        })}
      </svg>

      {pins.map((p) => (
        <button
          key={p.organId}
          type="button"
          onClick={() => onSelect(p.organId)}
          className="pointer-events-auto absolute inline-flex -translate-y-1/2 items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors hover:border-[var(--accent)]"
          style={{
            left: p.side === "right" ? p.tagX : undefined,
            right: p.side === "left" ? `calc(100% - ${p.tagX}px)` : undefined,
            top: p.tagY,
            background: "var(--surface-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.color }} />
          <span>{p.label}</span>
        </button>
      ))}
    </div>
  );
}
