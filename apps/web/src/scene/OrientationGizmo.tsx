import { GizmoHelper, GizmoViewcube } from "@react-three/drei";
import { useAnatomyStore } from "../store/useAnatomyStore";

interface Props {
  isMobile: boolean;
}

export function OrientationGizmo({ isMobile }: Props) {
  const theme = useAnatomyStore((s) => s.theme);
  if (isMobile) return null;

  return (
    <GizmoHelper alignment="top-right" margin={[54, 98]} renderPriority={2}>
      <GizmoViewcube
        faces={["LEFT", "RIGHT", "SUP", "INF", "ANT", "POST"]}
        color={theme === "dark" ? "#232d3b" : "#eef1f5"}
        textColor={theme === "dark" ? "#dce4ee" : "#222b36"}
        strokeColor={theme === "dark" ? "#415066" : "#b8c3d0"}
        hoverColor={theme === "dark" ? "#1c7c87" : "#0e8a96"}
        opacity={0.94}
      />
    </GizmoHelper>
  );
}
