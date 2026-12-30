import * as THREE from "three";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";

let bvhPatched = false;

export function ensureBvhPatched() {
  if (bvhPatched) return;
  THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
  bvhPatched = true;
}

export function buildMeshBvh(mesh: THREE.Mesh) {
  ensureBvhPatched();
  const geo = mesh.geometry;
  if (!geo || !geo.attributes?.position) return;
  if (!geo.boundsTree) {
    geo.computeBoundsTree({ maxLeafTris: 12 });
  }
}

/**
 * Incrementally computes BVH trees in small time-sliced chunks so loading 1,100+
 * meshes never freezes the main thread or drops frames.
 */
export function scheduleIdleBvhBuild(
  meshes: THREE.Mesh[],
  chunkBudgetMs = 5,
  onComplete?: () => void
): () => void {
  ensureBvhPatched();
  let index = 0;
  let cancelled = false;
  let timerId: number | null = null;

  const scheduleNext = (fn: () => void) => {
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      timerId = (window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        fn,
        { timeout: 60 }
      );
    } else {
      timerId = globalThis.setTimeout(fn, 0) as unknown as number;
    }
  };

  const runChunk = () => {
    if (cancelled) return;
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    while (index < meshes.length) {
      buildMeshBvh(meshes[index++]);
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - start >= chunkBudgetMs) break;
    }
    if (index < meshes.length) {
      scheduleNext(runChunk);
    } else {
      onComplete?.();
    }
  };

  if (meshes.length === 0) {
    onComplete?.();
    return () => {};
  }

  scheduleNext(runChunk);
  return () => {
    cancelled = true;
    if (timerId !== null) {
      if (typeof window !== "undefined" && "cancelIdleCallback" in window) {
        (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(timerId);
      } else {
        globalThis.clearTimeout(timerId);
      }
    }
  };
}

export function disposeMeshBvh(mesh: THREE.Mesh) {
  const geo = mesh.geometry;
  if (geo?.boundsTree && typeof geo.disposeBoundsTree === "function") {
    geo.disposeBoundsTree();
  }
}
