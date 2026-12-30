import { Component, type ReactNode } from "react";
import { EffectComposer, N8AO, Outline, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import type * as THREE from "three";
import { SYSTEM_PROCESSES } from "../data/systemProcesses";
import { useAnatomyStore } from "../store/useAnatomyStore";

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
}

export function PostProcessingEffects({
  selectedMeshes,
  isMobile,
  isInteracting = false,
  selectionIsNerve = false,
}: Props) {
  const quality = useAnatomyStore((s) => s.quality);
  const theme = useAnatomyStore((s) => s.theme);
  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  if (isMobile || quality === "mobile") return null;

  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const processDeck = activeProcessId ? SYSTEM_PROCESSES.find((d) => d.id === activeProcessId) : null;
  const edgeHex = processDeck
    ? parseInt(processDeck.accentHex.slice(1), 16)
    : selectionIsNerve
      ? 0x00c8ff
      : 0xffc233;
  const hiddenHex = processDeck ? edgeHex : selectionIsNerve ? 0x0088cc : 0xff8800;

  // Pause heavy ambient occlusion while actively dragging/zooming for silky 60-120fps orbit
  const enableAo = !isInteracting;

  return (
    <EffectsBoundary>
      <EffectComposer multisampling={!isInteracting && quality === "high" ? 4 : 0} enableNormalPass={false}>
        {enableAo ? (
          <N8AO
            halfRes={quality !== "high"}
            aoRadius={0.055}
            distanceFalloff={0.85}
            intensity={theme === "dark" ? 2.1 : processDeck ? 1.95 : 1.75}
            quality={quality === "high" ? "medium" : "low"}
          />
        ) : (
          <></>
        )}
        <Outline
          selection={selectedMeshes}
          blendFunction={BlendFunction.ALPHA}
          edgeStrength={processDeck ? 2.6 : 5.5}
          visibleEdgeColor={edgeHex}
          hiddenEdgeColor={hiddenHex}
          pulseSpeed={reducedMotion || processDeck ? 0 : 0.3}
          width={processDeck ? 720 : 900}
          xRay={!processDeck}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </EffectsBoundary>
  );
}
