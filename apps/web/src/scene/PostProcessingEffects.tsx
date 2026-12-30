import { Component, type ReactNode } from "react";
import { EffectComposer, N8AO, Outline, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import type * as THREE from "three";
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
}

export function PostProcessingEffects({ selectedMeshes, isMobile, isInteracting = false }: Props) {
  const quality = useAnatomyStore((s) => s.quality);
  const theme = useAnatomyStore((s) => s.theme);
  if (isMobile || quality === "mobile") return null;

  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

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
            intensity={theme === "dark" ? 2.1 : 1.75}
            quality={quality === "high" ? "medium" : "low"}
          />
        ) : (
          <></>
        )}
        <Outline
          selection={selectedMeshes}
          blendFunction={BlendFunction.ALPHA}
          edgeStrength={5.5}
          visibleEdgeColor={0xffc233}
          hiddenEdgeColor={0xff8800}
          pulseSpeed={reducedMotion ? 0 : 0.3}
          width={900}
          xRay={true}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </EffectsBoundary>
  );
}
