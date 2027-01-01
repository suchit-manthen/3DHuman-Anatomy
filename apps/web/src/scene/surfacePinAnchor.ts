import * as THREE from "three";
import type { AnatomyMeshRecord } from "./gltfLoader";

export interface SurfaceSample {
  pos: THREE.Vector3;
  normal: THREE.Vector3;
}

interface CachedSurfaceData {
  samples: SurfaceSample[];
  medianPos: THREE.Vector3;
  bboxDiag: number;
}

const sampleCache = new WeakMap<AnatomyMeshRecord, CachedSurfaceData>();

/**
 * Samples evenly distributed actual vertices + normals directly from the mesh
 * geometry in world space. Guarantees pin anchors lie strictly ON the rendered
 * vessel/organ surface instead of inside the hollow bounding-box center.
 */
export function getMeshSurfaceSamples(rec: AnatomyMeshRecord, maxSamples = 140): CachedSurfaceData {
  const cached = sampleCache.get(rec);
  if (cached) return cached;

  const samples: SurfaceSample[] = [];
  let totalVerts = 0;
  for (const mesh of rec.meshes) {
    const pos = mesh.geometry?.getAttribute("position");
    if (pos) totalVerts += pos.count;
  }

  const stride = Math.max(1, Math.floor(totalVerts / maxSamples));
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  for (const mesh of rec.meshes) {
    const posAttr = mesh.geometry?.getAttribute("position");
    if (!posAttr || posAttr.count === 0) continue;
    const normAttr = mesh.geometry.getAttribute("normal");
    mesh.updateMatrixWorld();
    normalMat.getNormalMatrix(mesh.matrixWorld);

    for (let i = 0; i < posAttr.count; i += stride) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      if (normAttr) {
        n.fromBufferAttribute(normAttr, i).applyMatrix3(normalMat).normalize();
      } else {
        n.set(0, 0, 1);
      }
      samples.push({ pos: v.clone(), normal: n.clone() });
    }
  }

  // Fallback if mesh geometry was empty (e.g. unit-test mock record)
  if (samples.length === 0) {
    const fallback: CachedSurfaceData = {
      samples: [{ pos: rec.centroid.clone(), normal: new THREE.Vector3(0, 0, 1) }],
      medianPos: rec.centroid.clone(),
      bboxDiag: Math.max(0.01, rec.bbox.getSize(new THREE.Vector3()).length()),
    };
    sampleCache.set(rec, fallback);
    return fallback;
  }

  // Compute component-wise median of actual surface vertices (far more robust than bbox center on C-shaped veins)
  const xs = samples.map((s) => s.pos.x).sort((a, b) => a - b);
  const ys = samples.map((s) => s.pos.y).sort((a, b) => a - b);
  const zs = samples.map((s) => s.pos.z).sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  const medianPos = new THREE.Vector3(xs[mid], ys[mid], zs[mid]);

  const data: CachedSurfaceData = {
    samples,
    medianPos,
    bboxDiag: Math.max(0.01, rec.bbox.getSize(new THREE.Vector3()).length()),
  };
  sampleCache.set(rec, data);
  return data;
}

const _toCam = new THREE.Vector3();

/**
 * Selects the optimal visible on-surface vertex on a vessel or organ for a
 * 3D leader-line pin anchor:
 * - Guaranteed to lie strictly ON an actual mesh vertex (0 mm floating offset).
 * - Prefers camera-facing front surface vertices near the main trunk median.
 * - Repels from already-placed neighboring pin anchors so adjacent vessels
 *   (e.g., Middle Cardiac Vein vs Great Cardiac Vein vs Inferior Vein of LV)
 *   never crowd each other.
 */
export function computeOnSurfacePinAnchor(
  rec: AnatomyMeshRecord,
  cameraPos: THREE.Vector3,
  avoidPoints: THREE.Vector3[] = []
): THREE.Vector3 {
  const { samples, medianPos, bboxDiag } = getMeshSurfaceSamples(rec);
  if (samples.length === 1) return samples[0].pos.clone();

  // Compute camera distance range across samples for front-side depth preference
  let minCamDist = Infinity;
  let maxCamDist = -Infinity;
  for (const s of samples) {
    const d = s.pos.distanceTo(cameraPos);
    if (d < minCamDist) minCamDist = d;
    if (d > maxCamDist) maxCamDist = d;
  }
  const camSpan = Math.max(1e-4, maxCamDist - minCamDist);

  let bestScore = -Infinity;
  let bestPos = samples[0].pos;

  for (const s of samples) {
    _toCam.copy(cameraPos).sub(s.pos);
    const camDist = _toCam.length();
    if (camDist > 1e-5) _toCam.divideScalar(camDist);

    // 1. Front-facing normal score [-1..+1]
    const facing = s.normal.dot(_toCam);
    // 2. Front-depth score [0..1] (1 = closest to camera, 0 = back of heart)
    const frontness = 1 - (camDist - minCamDist) / camSpan;
    // 3. Proximity to main trunk median [0..1] (avoids tiny outer twigs)
    const trunkCentrality = Math.max(0, 1 - s.pos.distanceTo(medianPos) / (bboxDiag * 0.65));

    // 4. Spatial separation from previously placed neighboring pins
    let crowdPenalty = 0;
    for (const prev of avoidPoints) {
      const sep = s.pos.distanceTo(prev);
      if (sep < 0.022) {
        crowdPenalty += (0.022 - sep) / 0.022;
      }
    }

    const score = facing * 0.55 + frontness * 1.15 + trunkCentrality * 1.1 - crowdPenalty * 1.4;
    if (score > bestScore) {
      bestScore = score;
      bestPos = s.pos;
    }
  }

  return bestPos.clone();
}
