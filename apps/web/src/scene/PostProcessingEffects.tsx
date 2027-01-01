import { Component, type ReactNode } from "react";
import { EffectComposer, N8AO, Outline, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import type * as THREE from "three";
import { SYSTEM_PROCESSES } from "../data/systemProcesses";
import { useAnatomyStore } from "../store/useAnatomyStore";
import { getSpotlightGrade, type SpotlightFamily } from "./materials";

class EffectsBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface Props {
  selectedMeshes: THREE.Mesh[];
  isMobile: boolean;
  isInteracting?: boolean;
  selectionIsNerve?: boolean;
  spotlightActive?: boolean;
  spotlightFamily?: SpotlightFamily;
  studyMode?: boolean;
  studyHasLesion?: boolean;
}

export function PostProcessingEffects({
  selectedMeshes,
  isMobile,
  isInteracting = false,
  selectionIsNerve = false,
  spotlightActive = false,
  spotlightFamily = "default",
  studyMode = false,
  studyHasLesion = false,
}: Props) {
  const quality = useAnatomyStore((s) => s.quality);
  const theme = useAnatomyStore((s) => s.theme);
  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  if (isMobile || quality === "mobile") return null;

  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const isDark = theme === "dark";
  const processDeck = activeProcessId ? SYSTEM_PROCESSES.find((d) => d.id === activeProcessId) : null;
  const spotGrade = getSpotlightGrade(isDark, spotlightFamily);

  const edgeHex = studyMode
    ? studyHasLesion
      ? isDark ? 0xff4d58 : 0xb91c1c
      : isDark ? 0x2dd4bf : 0x0a5c66
    : processDeck
      ? parseInt(processDeck.accentHex.slice(1), 16)
      : spotlightActive
        ? spotGrade.edgeHex
        : selectionIsNerve
          ? 0x00c8ff
          : 0xffc233;
  const hiddenHex = studyMode
    ? studyHasLesion
      ? 0x991b1b
      : isDark ? 0x0f766e : 0x155e75
    : processDeck
      ? edgeHex
      : spotlightActive
        ? spotGrade.hiddenEdgeHex
        : selectionIsNerve
          ? 0x0088cc
          : 0xff8800;

  // Pause heavy ambient occlusion while actively dragging/zooming for silky 60-120fps orbit
  const enableAo = !isInteracting;

  return (
    <EffectsBoundary>
      <EffectComposer multisampling={!isInteracting && quality === "high" ? 4 : 0} enableNormalPass={false}>
        {enableAo ? (
          <N8AO
            halfRes={quality !== "high"}
            aoRadius={0.032}
            distanceFalloff={0.85}
            intensity={isDark ? 1.45 : processDeck || studyMode ? 1.4 : 1.28}
            color={isDark ? "#0d1424" : "#222c3c"}
            quality={quality === "high" ? "medium" : "low"}
          />
        ) : (
          <></>
        )}
        <Outline
          selection={selectedMeshes}
          blendFunction={BlendFunction.ALPHA}
          edgeStrength={studyMode ? (studyHasLesion ? 4.2 : 3.2) : processDeck ? 2.6 : spotlightActive ? 7.8 : 5.5}
          visibleEdgeColor={edgeHex}
          hiddenEdgeColor={hiddenHex}
          pulseSpeed={reducedMotion || processDeck || (studyMode && !studyHasLesion) ? 0 : spotlightActive ? 0.55 : 0.3}
          width={studyMode || processDeck ? 760 : spotlightActive ? 1050 : 900}
          xRay={!processDeck && !studyMode}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </EffectsBoundary>
  );
}
