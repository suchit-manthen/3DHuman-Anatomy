import { useEffect, useMemo, useRef, useState } from "react";
import { Hud, OrthographicCamera } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useAnatomyStore } from "../store/useAnatomyStore";

interface Props {
  isMobile: boolean;
  onSelectDirection: (dir: [number, number, number]) => void;
}

// BoxGeometry material order: +X, -X, +Y, -Y, +Z, -Z
const CUBE_FACES: { label: string; dir: [number, number, number] }[] = [
  { label: "LEFT", dir: [1, 0, 0] },
  { label: "RIGHT", dir: [-1, 0, 0] },
  { label: "SUP", dir: [0, 0.996, 0.088] },
  { label: "INF", dir: [0, -0.996, 0.088] },
  { label: "ANT", dir: [0, 0, 1] },
  { label: "POST", dir: [0, 0, -1] },
];

function makeFaceTexture(label: string, bg: string, fg: string, border: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 122);
    ctx.fillStyle = fg;
    ctx.font = "600 26px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 64, 65);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom lightweight anatomical Orientation Cube rendered above post-processing.
 * Unlike Drei's GizmoHelper (which calculates orbit radius from world [0,0,0] feet),
 * clicking any face emits its anatomical normal so the camera smoothly rotates
 * around the user's CURRENT target (skull, ribcage, heart, etc.) at the current zoom.
 */
export function OrientationGizmo({ isMobile, onSelectDirection }: Props) {
  const theme = useAnatomyStore((s) => s.theme);
  const { size, camera, invalidate } = useThree();
  const cubeRef = useRef<THREE.Mesh>(null);
  const [hoveredFace, setHoveredFace] = useState<number | null>(null);
  const invMat = useMemo(() => new THREE.Matrix4(), []);

  const materials = useMemo(() => {
    const bg = theme === "dark" ? "#232d3b" : "#eef1f5";
    const fg = theme === "dark" ? "#e5ecf4" : "#1e2733";
    const border = theme === "dark" ? "#415066" : "#b8c3d0";
    const hoverBg = theme === "dark" ? "#1c7c87" : "#0e8a96";
    return CUBE_FACES.map((face, idx) => {
      const isHover = hoveredFace === idx;
      const tex = makeFaceTexture(face.label, isHover ? hoverBg : bg, isHover ? "#ffffff" : fg, border);
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94 });
    });
  }, [theme, hoveredFace]);

  useEffect(() => {
    return () => {
      materials.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    };
  }, [materials]);

  useFrame(() => {
    if (!cubeRef.current) return;
    invMat.copy(camera.matrixWorld).invert();
    cubeRef.current.quaternion.setFromRotationMatrix(invMat);
  });

  if (isMobile) return null;

  const posX = size.width / 2 - 54;
  const posY = size.height / 2 - 98;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const matIdx = e.face?.materialIndex;
    if (matIdx === undefined || !CUBE_FACES[matIdx]) return;
    onSelectDirection(CUBE_FACES[matIdx].dir);
    invalidate();
  };

  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const idx = e.face?.materialIndex ?? null;
    if (idx !== hoveredFace) {
      setHoveredFace(idx);
      invalidate();
    }
  };

  return (
    <Hud renderPriority={2}>
      <OrthographicCamera makeDefault position={[0, 0, 200]} near={1} far={500} />
      <mesh
        ref={cubeRef}
        position={[posX, posY, 0]}
        material={materials}
        onClick={handleClick}
        onPointerMove={handleMove}
        onPointerOut={() => {
          setHoveredFace(null);
          invalidate();
        }}
      >
        <boxGeometry args={[52, 52, 52]} />
      </mesh>
    </Hud>
  );
}
