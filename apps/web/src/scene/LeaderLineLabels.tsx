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
                stroke="var(--border-strong)"
                strokeWidth={1.15}
                opacity={0.85}
              />
              <circle cx={p.anchorX} cy={p.anchorY} r={3} fill={p.color} stroke="var(--surface-panel)" strokeWidth={1.2} />
            </g>
          );
        })}
      </svg>

      {pins.map((p) => (
        <button
          key={p.organId}
          type="button"
          onClick={() => onSelect(p.organId)}
          className="pointer-events-auto absolute -translate-y-1/2 rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors hover:border-[var(--accent)]"
          style={{
            left: p.side === "right" ? p.tagX : undefined,
            right: p.side === "left" ? `calc(100% - ${p.tagX}px)` : undefined,
            top: p.tagY,
            background: "var(--surface-panel)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
            boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
          }}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
