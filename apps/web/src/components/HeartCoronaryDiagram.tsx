import { getStudyRoleHex } from "../scene/materials";

interface Props {
  activeStepId: string | null;
  isDark: boolean;
  onSelectStep: (stepId: string) => void;
}

/**
 * Interactive, theme-adaptive 2D schematic synced 1:1 with the 3D Heart & Coronary
 * Circulation model. Colors match getStudyRoleHex() for instant human visual pairing
 * between 2D coronary/conduction anatomy and 3D meshes in both Light and Dark mode.
 */
export function HeartCoronaryDiagram({ activeStepId, isDark, onSelectStep }: Props) {
  const artery = getStudyRoleHex("artery", isDark);
  const vein = getStudyRoleHex("vein", isDark);
  const rca = getStudyRoleHex("nerve", isDark);
  const valve = getStudyRoleHex("valve", isDark);
  const primary = getStudyRoleHex("primary", isDark);
  const lesion = getStudyRoleHex("lesion", isDark);
  const ink = isDark ? "#e2e8f0" : "#1e293b";
  const muted = isDark ? "#94a3b8" : "#475569";
  const shellFill = isDark ? "rgba(148, 172, 200, 0.12)" : "rgba(71, 85, 105, 0.08)";
  const shellStroke = isDark ? "rgba(148, 172, 200, 0.42)" : "rgba(71, 85, 105, 0.35)";

  const isLadActive = activeStepId === "lad-occlusion" || activeStepId === "coronary-arteries";
  const isRcaActive = activeStepId === "rca-occlusion" || activeStepId === "coronary-arteries";
  const isLcxActive = activeStepId === "lcx-occlusion" || activeStepId === "coronary-arteries";
  const isVeinActive = activeStepId === "cardiac-veins";
  const isValveActive = activeStepId === "valves-papillary";

  return (
    <div
      className="rounded-md border p-2.5"
      style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10.5px]">
        <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
          Coronary Tree &amp; Conduction Map
        </span>
        <span style={{ color: "var(--text-muted)" }}>Tap any vessel to focus 3D</span>
      </div>

      <svg
        viewBox="0 0 320 186"
        role="img"
        aria-label="Interactive coronary arterial, venous, valve, and cardiac conduction diagram"
        className="h-auto w-full select-none"
      >
        {/* Stylized Heart Silhouette */}
        <path
          d="M 158 46 C 122 24, 68 42, 72 92 C 76 134, 128 162, 168 174 C 216 158, 252 126, 246 82 C 242 46, 200 28, 158 46 Z"
          fill={shellFill}
          stroke={shellStroke}
          strokeWidth={1.4}
        />

        {/* Aortic Root & Pulmonary Trunk */}
        <path
          d="M 142 46 C 142 18, 174 14, 186 24"
          fill="none"
          stroke={artery}
          strokeWidth={5.5}
          strokeLinecap="round"
          opacity={0.75}
        />
        <text x={156} y={14} fontSize={8.5} fontWeight={600} fill={muted}>
          Aortic Arch
        </text>

        {/* Valve Plane (clickable) */}
        <g
          onClick={() => onSelectStep("valves-papillary")}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label="Focus cardiac valves in 3D"
        >
          <ellipse
            cx={154}
            cy={74}
            rx={34}
            ry={11}
            fill={isValveActive ? valve : "transparent"}
            fillOpacity={isValveActive ? 0.22 : 0}
            stroke={valve}
            strokeWidth={isValveActive ? 2.2 : 1.3}
            strokeDasharray={isValveActive ? undefined : "3 2"}
          />
          <text x={154} y={77} textAnchor="middle" fontSize={8} fontWeight={600} fill={valve}>
            Valve Plane (4)
          </text>
        </g>

        {/* Conduction System Overlay (SA -> AV -> Bundles — clickable to open 3D Conduction HD view!) */}
        <g
          onClick={() => onSelectStep("conduction-system")}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label="Inspect 3D cardiac conduction system"
          opacity={activeStepId === "conduction-system" ? 1 : 0.88}
        >
          <circle cx={96} cy={62} r={activeStepId === "conduction-system" ? 5 : 4} fill={rca} stroke={isDark ? "#0f172a" : "#ffffff"} strokeWidth={1.3} />
          <text x={55} y={64} fontSize={8} fontWeight={700} fill={activeStepId === "conduction-system" ? rca : ink}>
            SA Node
          </text>
          <path d="M 98 65 Q 116 82 134 90" fill="none" stroke={rca} strokeWidth={activeStepId === "conduction-system" ? 1.8 : 1.1} strokeDasharray="2 2" />
          <circle cx={136} cy={91} r={activeStepId === "conduction-system" ? 4.5 : 3.5} fill={primary} stroke={isDark ? "#0f172a" : "#ffffff"} strokeWidth={1.2} />
          <text x={98} y={103} fontSize={8} fontWeight={700} fill={activeStepId === "conduction-system" ? primary : ink}>
            AV Node
          </text>
          <path d="M 138 94 L 154 114 L 146 146 M 154 114 L 176 148" fill="none" stroke={rca} strokeWidth={activeStepId === "conduction-system" ? 1.9 : 1.1} strokeDasharray="2 2" />
        </g>

        {/* RCA Path (clickable) */}
        <g
          onClick={() => onSelectStep(activeStepId === "rca-occlusion" ? "coronary-arteries" : "rca-occlusion")}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label="Inspect Right Coronary Artery"
        >
          <path
            d="M 140 50 C 108 58, 86 90, 96 126 C 104 146, 128 156, 152 162"
            fill="none"
            stroke={activeStepId === "rca-occlusion" ? lesion : rca}
            strokeWidth={isRcaActive ? 3.8 : 2.5}
            strokeLinecap="round"
          />
          <text x={24} y={118} fontSize={9.5} fontWeight={700} fill={activeStepId === "rca-occlusion" ? lesion : rca}>
            RCA
          </text>
          <text x={18} y={129} fontSize={7.5} fill={muted}>
            SA / AV / PDA
          </text>
        </g>

        {/* LCA -> LAD Path (clickable) */}
        <g
          onClick={() => onSelectStep(activeStepId === "lad-occlusion" ? "coronary-arteries" : "lad-occlusion")}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label="Inspect Left Anterior Descending Artery"
        >
          <path
            d="M 164 52 C 176 62, 182 88, 174 128 C 171 144, 168 158, 165 170"
            fill="none"
            stroke={activeStepId === "lad-occlusion" ? lesion : artery}
            strokeWidth={isLadActive ? 4 : 2.7}
            strokeLinecap="round"
          />
          {/* Septal Perforators */}
          <path
            d="M 177 104 L 160 110 M 175 120 L 158 126 M 172 136 L 157 142"
            fill="none"
            stroke={activeStepId === "lad-occlusion" ? lesion : artery}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <text x={182} y={145} fontSize={9.5} fontWeight={700} fill={activeStepId === "lad-occlusion" ? lesion : artery}>
            LAD
          </text>
          <text x={182} y={156} fontSize={7.5} fill={muted}>
            Ant. LV + 2/3 Septum
          </text>
        </g>

        {/* LCx Path (clickable) */}
        <g
          onClick={() => onSelectStep(activeStepId === "lcx-occlusion" ? "coronary-arteries" : "lcx-occlusion")}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label="Inspect Left Circumflex Artery"
        >
          <path
            d="M 174 60 C 204 62, 232 76, 240 104 C 243 116, 236 126, 224 134"
            fill="none"
            stroke={activeStepId === "lcx-occlusion" ? lesion : artery}
            strokeWidth={isLcxActive ? 3.8 : 2.4}
            strokeLinecap="round"
          />
          <text x={252} y={92} fontSize={9.5} fontWeight={700} fill={activeStepId === "lcx-occlusion" ? lesion : artery}>
            LCx
          </text>
          <text x={246} y={103} fontSize={7.5} fill={muted}>
            Lateral LV
          </text>
        </g>

        {/* Coronary Sinus & Cardiac Veins (clickable) */}
        <g
          onClick={() => onSelectStep("cardiac-veins")}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label="Inspect Coronary Sinus and Cardiac Veins"
        >
          <path
            d="M 222 126 C 200 134, 174 132, 146 122"
            fill="none"
            stroke={isVeinActive ? primary : vein}
            strokeWidth={isVeinActive ? 4.4 : 2.6}
            strokeLinecap="round"
            opacity={isVeinActive ? 1 : 0.78}
          />
          <text x={238} y={128} fontSize={8.5} fontWeight={700} fill={isVeinActive ? primary : vein}>
            Coronary Sinus
          </text>
          <text x={238} y={138} fontSize={7.5} fill={muted}>
            Posterior AV groove
          </text>
        </g>
      </svg>
    </div>
  );
}
