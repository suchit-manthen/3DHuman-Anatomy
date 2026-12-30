import { useState } from "react";
import { X, Microscope } from "lucide-react";
import { MICRO_INSETS } from "../data/systems";
import type { MicroInsetSlug } from "../data/types";

interface Props {
  slug: MicroInsetSlug;
  onClose: () => void;
}

const SKIN_LAYERS = [
  { id: "stratum-corneum", y: 24, h: 24, color: "#E6C7B0", label: "Stratum Corneum", detail: "Dead keratinized squamous cells forming the primary water-resistant barrier." },
  { id: "epidermis", y: 48, h: 38, color: "#D9AD91", label: "Viable Epidermis", detail: "Strata granulosum, spinosum, and basale containing keratinocytes & melanocytes." },
  { id: "dermis", y: 86, h: 98, color: "#C9857E", label: "Dermis (Papillary & Reticular)", detail: "Dense collagen/elastin matrix housing capillary loops, nerves, hair follicles, sebaceous and sweat glands." },
  { id: "hypodermis", y: 184, h: 64, color: "#E3C678", label: "Hypodermis (Subcutaneous)", detail: "Adipose and loose connective tissue insulating core heat and anchoring skin to deep fascia." },
];

export function MicroAnatomyModal({ slug, onClose }: Props) {
  const meta = MICRO_INSETS[slug];
  const [activeLayer, setActiveLayer] = useState<string>(SKIN_LAYERS[0].id);
  const selectedSkin = SKIN_LAYERS.find((l) => l.id === activeLayer) ?? SKIN_LAYERS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="micro-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-lg border"
        style={{ background: "var(--surface-panel)", borderColor: "var(--border-strong)", boxShadow: "var(--shadow-float)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b px-5 py-3.5" style={{ borderColor: "var(--border-hairline)" }}>
          <div className="flex items-center gap-2.5">
            <Microscope className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
            <div>
              <h2 id="micro-modal-title" className="text-base font-semibold leading-tight">
                {meta.title}
              </h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {meta.subtitle} · <span className="tabular-nums">{meta.scaleLabel}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded border hover:opacity-80"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
            aria-label="Close microscopic view"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {slug === "skin-strata" && (
            <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
              <svg viewBox="0 0 380 265" className="h-auto w-full rounded border" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
                {SKIN_LAYERS.map((layer) => (
                  <g key={layer.id} onClick={() => setActiveLayer(layer.id)} className="cursor-pointer">
                    <rect
                      x={20}
                      y={layer.y}
                      width={340}
                      height={layer.h}
                      fill={layer.color}
                      stroke={activeLayer === layer.id ? "#0E8A96" : "rgba(0,0,0,0.18)"}
                      strokeWidth={activeLayer === layer.id ? 2.5 : 1}
                    />
                    <text x={32} y={layer.y + Math.min(20, layer.h * 0.6)} fontSize={11} fontWeight={600} fill="#1E242B">
                      {layer.label}
                    </text>
                  </g>
                ))}
                {/* Hair follicle & sweat gland */}
                <path d="M 250 12 L 244 196" stroke="#5A4032" strokeWidth={5} strokeLinecap="round" />
                <ellipse cx={243} cy={196} rx={10} ry={13} fill="#6E4E3E" />
                <ellipse cx={263} cy={118} rx={13} ry={9} fill="#E9D5B0" stroke="#9B8258" strokeWidth={1} />
                <path d="M 308 26 C 316 80 296 125 314 166 C 322 178 302 184 300 170" fill="none" stroke="#366294" strokeWidth={2.5} />
                {/* Dermal capillary loops */}
                <path d="M 90 184 Q 95 100 108 100 Q 121 100 124 184" fill="none" stroke="#B93338" strokeWidth={2.5} />
                <path d="M 124 184 Q 140 120 154 184" fill="none" stroke="#365F96" strokeWidth={2.5} />
                <text x={242} y={240} fontSize={9.5} fill="#2A2E33">Hair follicle & bulb</text>
                <text x={286} y={222} fontSize={9.5} fill="#2A2E33">Eccrine gland</text>
              </svg>
              <div className="flex flex-col justify-between gap-3">
                <div className="rounded border p-3.5" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
                  <div className="text-sm font-semibold">{selectedSkin.label}</div>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {selectedSkin.detail}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SKIN_LAYERS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setActiveLayer(l.id)}
                      className="rounded border px-2 py-1 text-xs font-medium"
                      style={{
                        borderColor: activeLayer === l.id ? "var(--accent)" : "var(--border-hairline)",
                        background: activeLayer === l.id ? "var(--accent-tint)" : "var(--surface-panel)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {l.label.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {slug === "capillary-bed" && (
            <svg viewBox="0 0 540 210" className="h-auto w-full rounded border" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
              <path d="M 25 105 L 130 105" stroke="#B93338" strokeWidth={18} strokeLinecap="round" />
              <path d="M 410 105 L 515 105" stroke="#365F96" strokeWidth={18} strokeLinecap="round" />
              {/* Anastomosing capillary mesh */}
              {[50, 78, 105, 132, 160].map((y, idx) => (
                <path
                  key={y}
                  d={`M 130 105 C 185 ${y} 355 ${y} 410 105`}
                  fill="none"
                  stroke={idx < 2 ? "#A83B4B" : idx === 2 ? "#7E486F" : "#4E568A"}
                  strokeWidth={4.5}
                />
              ))}
              <path d="M 200 66 L 235 144 M 275 56 L 280 155 M 335 72 L 315 138" stroke="#7A4C72" strokeWidth={3} opacity={0.85} />
              <text x={32} y={78} fontSize={12} fontWeight={600} fill="#B93338">Arteriole (O₂ high)</text>
              <text x={208} y={32} fontSize={12} fontWeight={600} fill="var(--text-primary)">Capillary Bed (5–10 µm)</text>
              <text x={392} y={78} fontSize={12} fontWeight={600} fill="#365F96">Venule (CO₂ high)</text>
              <text x={158} y={190} fontSize={10.5} fill="var(--text-secondary)">O₂ & nutrients diffuse out → tissue cells ← CO₂ & waste enter</text>
            </svg>
          )}

          {slug === "nephron" && (
            <svg viewBox="0 0 540 220" className="h-auto w-full rounded border" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
              <circle cx={96} cy={88} r={34} fill="#E6D1BA" stroke="#9C6B4E" strokeWidth={2.5} />
              <path d="M 50 78 C 82 68 112 72 104 94 C 94 114 78 96 106 84" fill="none" stroke="#B93338" strokeWidth={6} strokeLinecap="round" />
              <path
                d="M 128 90 C 165 65 182 115 215 90 C 236 78 232 186 254 188 C 276 190 272 78 302 82 C 330 86 346 112 375 84 L 442 84 L 442 194"
                fill="none"
                stroke="#B58238"
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text x={42} y={145} fontSize={11} fontWeight={600} fill="var(--text-primary)">Glomerulus &amp; Bowman's</text>
              <text x={152} y={62} fontSize={11} fill="var(--text-primary)">PCT (reabsorption)</text>
              <text x={208} y={208} fontSize={11} fill="var(--text-primary)">Loop of Henle</text>
              <text x={320} y={62} fontSize={11} fill="var(--text-primary)">DCT</text>
              <text x={452} y={144} fontSize={11} fontWeight={600} fill="var(--text-primary)">Collecting duct</text>
            </svg>
          )}

          {slug === "alveolus" && (
            <svg viewBox="0 0 540 215" className="h-auto w-full rounded border" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
              <path d="M 270 15 L 270 64" stroke="#6D8DA6" strokeWidth={24} />
              <circle cx={270} cy={126} r={66} fill="#EED9DC" stroke="#A66D76" strokeWidth={4} />
              <path d="M 90 126 C 145 126 168 188 270 198 C 372 188 395 126 450 126" fill="none" stroke="#365F96" strokeWidth={14} strokeLinecap="round" />
              <path d="M 270 198 C 372 188 395 126 450 126" fill="none" stroke="#B93338" strokeWidth={14} strokeLinecap="round" />
              <text x={294} y={38} fontSize={11} fontWeight={600} fill="var(--text-primary)">Bronchiole airflow</text>
              <text x={206} y={120} fontSize={12} fontWeight={600} fill="#1E242B">Alveolar air sac</text>
              <text x={216} y={138} fontSize={10} fill="#3F4752">O₂ ↓   ·   ↑ CO₂</text>
              <text x={68} y={108} fontSize={10.5} fontWeight={600} fill="#365F96">Deoxy. blood in</text>
              <text x={392} y={108} fontSize={10.5} fontWeight={600} fill="#B93338">Oxy. blood out</text>
            </svg>
          )}

          {slug === "lymph-node" && (
            <svg viewBox="0 0 540 215" className="h-auto w-full rounded border" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
              <path d="M 55 70 L 165 86 M 50 148 L 165 130" stroke="#4E8D5E" strokeWidth={9} strokeLinecap="round" />
              <ellipse cx={275} cy={108} rx={115} ry={74} fill="#CBE0CE" stroke="#3F744C" strokeWidth={4} />
              {[
                [215, 76], [268, 60], [322, 74], [218, 138], [272, 152], [326, 136],
              ].map(([cx, cy]) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={16} fill="#7DB389" stroke="#3F744C" strokeWidth={1.5} />
              ))}
              <path d="M 388 108 L 485 108" stroke="#3F744C" strokeWidth={12} strokeLinecap="round" />
              <text x={38} y={52} fontSize={11} fontWeight={600} fill="#3F744C">Afferent vessels</text>
              <text x={242} y={112} fontSize={11} fontWeight={600} fill="#18321F">Paracortex / Hilum</text>
              <text x={402} y={90} fontSize={11} fontWeight={600} fill="#3F744C">Efferent vessel</text>
            </svg>
          )}

          <p className="mt-3.5 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {meta.note}
          </p>
        </div>
      </div>
    </div>
  );
}
