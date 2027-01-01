import * as THREE from "three";

export interface PanBounds {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export const DEFAULT_PAN_BOUNDS: PanBounds = {
  min: new THREE.Vector3(-1.15, -0.1, -1.15),
  max: new THREE.Vector3(1.15, 1.98, 1.15),
};

export interface CursorZoomOptions {
  minDistance?: number;
  maxDistance?: number;
  minSurfaceDistance?: number;
  hitSurface?: boolean;
  targetBounds?: PanBounds;
}

/**
 * Normalizes wheel delta across discrete mouse wheels (pixel/line/page modes),
 * precision laptop trackpads, and pinch-to-zoom gestures (ctrlKey === true).
 */
export function normalizeWheelDelta(deltaY: number, deltaMode: number, ctrlKey = false): number {
  let d = deltaY;
  if (deltaMode === 1) d *= 32; // Firefox DOM_DELTA_LINE
  else if (deltaMode === 2) d *= 240; // DOM_DELTA_PAGE
  if (ctrlKey) d *= 5.5; // Trackpad pinch sends small ctrl+wheel deltas
  return Math.max(-220, Math.min(220, d));
}

/**
 * Converts normalized wheel delta into a symmetric multiplicative zoom factor:
 * < 1 zooms IN toward cursor, > 1 zooms OUT away from cursor.
 */
export function wheelDeltaToZoomFactor(deltaY: number, deltaMode: number, ctrlKey = false): number {
  const norm = normalizeWheelDelta(deltaY, deltaMode, ctrlKey);
  const sensitivity = 0.0022;
  return Math.exp(norm * sensitivity);
}

export function isObjectTreeVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Clamps the orbit target inside safe bounds and returns the displacement applied
 * so callers can translate camera.position by the same vector without warping angle.
 */
export function clampOrbitTarget(target: THREE.Vector3, bounds: PanBounds = DEFAULT_PAN_BOUNDS): THREE.Vector3 {
  const prevX = target.x;
  const prevY = target.y;
  const prevZ = target.z;
  target.x = Math.max(bounds.min.x, Math.min(bounds.max.x, target.x));
  target.y = Math.max(bounds.min.y, Math.min(bounds.max.y, target.y));
  target.z = Math.max(bounds.min.z, Math.min(bounds.max.z, target.z));
  return new THREE.Vector3(target.x - prevX, target.y - prevY, target.z - prevZ);
}

const _raycaster = new THREE.Raycaster();
const _viewDir = new THREE.Vector3();
const _plane = new THREE.Plane();
const _planeHit = new THREE.Vector3();

/**
 * Finds the exact 3D anchor point under the cursor using BVH raycasting on visible
 * anatomy meshes. Falls back to the camera-facing plane through controls.target
 * when hovering empty background so zooming beside the skull stays in the skull region.
 */
export function computeCursorZoomAnchor(
  ndc: THREE.Vector2,
  camera: THREE.Camera,
  targets: THREE.Object3D[],
  fallbackPlaneTarget: THREE.Vector3,
  raycaster: THREE.Raycaster = _raycaster
): { point: THREE.Vector3; hitMesh: boolean } {
  camera.updateMatrixWorld();
  raycaster.setFromCamera(ndc, camera);

  if (targets.length > 0) {
    const hits = raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      const obj = hit.object;
      if (!isObjectTreeVisible(obj)) continue;
      if (obj instanceof THREE.Mesh) {
        const sys = obj.userData?.system as string | undefined;
        const mat = obj.material as THREE.Material | undefined;
        // Skip ultra-transparent outer skin/fascia envelopes when solid bone/organ lies right behind
        if (
          (sys === "integumentary" || sys === "regional") &&
          mat &&
          "opacity" in mat &&
          (mat as THREE.MeshStandardMaterial).opacity < 0.5 &&
          hits.length > 1
        ) {
          continue;
        }
        return { point: hit.point.clone(), hitMesh: true };
      }
    }
  }

  // Background fallback: intersect cursor ray with view-parallel plane through current target
  camera.getWorldDirection(_viewDir);
  _plane.setFromNormalAndCoplanarPoint(_viewDir, fallbackPlaneTarget);
  const intersected = raycaster.ray.intersectPlane(_plane, _planeHit);
  if (intersected) {
    return { point: _planeHit.clone(), hitMesh: false };
  }
  return { point: fallbackPlaneTarget.clone(), hitMesh: false };
}

/**
 * Applies pixel-locked cursor-anchored zoom (both Zoom IN and Zoom OUT):
 * Scales both (camera.position - anchor) and (target - anchor) by the exact same
 * clamped factor so the 3D point under the cursor stays glued to the same pixel
 * and orbiting afterward pivots smoothly around the inspected region.
 */
export function applyCursorZoomStep(
  camera: THREE.Camera,
  target: THREE.Vector3,
  anchor: THREE.Vector3,
  rawFactor: number,
  opts: CursorZoomOptions = {}
): number {
  const minDistance = opts.minDistance ?? 0.1;
  const maxDistance = opts.maxDistance ?? 5.4;
  const minSurfaceDistance = opts.minSurfaceDistance ?? 0.055;
  const hitSurface = opts.hitSurface ?? false;

  if (!Number.isFinite(rawFactor) || rawFactor <= 0 || Math.abs(rawFactor - 1) < 1e-6) {
    return 1;
  }

  const oldDistTarget = camera.position.distanceTo(target);
  const oldDistAnchor = camera.position.distanceTo(anchor);
  let factor = rawFactor;

  if (rawFactor < 1) {
    const minTargetFactor = oldDistTarget > 1e-6 ? minDistance / oldDistTarget : 1;
    const minAnchorFactor = hitSurface && oldDistAnchor > 1e-6 ? minSurfaceDistance / oldDistAnchor : 0;
    factor = Math.max(rawFactor, minTargetFactor, minAnchorFactor);
    if (factor > 1) factor = 1;
  } else {
    const maxTargetFactor = oldDistTarget > 1e-6 ? maxDistance / oldDistTarget : 1;
    factor = Math.min(rawFactor, maxTargetFactor);
    if (factor < 1) factor = 1;
  }

  if (Math.abs(factor - 1) < 1e-6) return 1;

  camera.position.sub(anchor).multiplyScalar(factor).add(anchor);
  target.sub(anchor).multiplyScalar(factor).add(anchor);

  if (opts.targetBounds) {
    const delta = clampOrbitTarget(target, opts.targetBounds);
    camera.position.add(delta);
  }

  camera.updateMatrixWorld();
  return factor;
}

export interface TouchPoint2D {
  x: number;
  y: number;
}

export interface PinchMetrics {
  midX: number;
  midY: number;
  distance: number;
}

/**
 * Computes midpoint (the touch equivalent of a desktop cursor) and span distance
 * between two active fingers during a mobile/tablet pinch gesture.
 */
export function computePinchMetrics(p1: TouchPoint2D, p2: TouchPoint2D): PinchMetrics {
  return {
    midX: (p1.x + p2.x) * 0.5,
    midY: (p1.y + p2.y) * 0.5,
    distance: Math.hypot(p2.x - p1.x, p2.y - p1.y),
  };
}

/**
 * Converts a two-finger span ratio into a symmetric multiplicative zoom factor:
 * spreading fingers apart (nextDist > prevDist) yields factor < 1 (zoom IN),
 * pinching fingers together yields factor > 1 (zoom OUT).
 */
export function pinchDistanceRatioToZoomFactor(prevDist: number, nextDist: number): number {
  if (!Number.isFinite(prevDist) || !Number.isFinite(nextDist) || prevDist < 8 || nextDist < 8) {
    return 1;
  }
  if (Math.abs(nextDist - prevDist) < 0.25) {
    return 1;
  }
  const raw = prevDist / nextDist;
  return Math.max(0.65, Math.min(1.55, raw));
}

const _panRight = new THREE.Vector3();
const _panUp = new THREE.Vector3();
const _panShift = new THREE.Vector3();
const _panForward = new THREE.Vector3();
const _toAnchor = new THREE.Vector3();

/**
 * Translates camera + orbit target in screen space so the anchored 3D point
 * tracks a moving two-finger midpoint 1:1 in CSS pixels.
 */
export function applyPinchPanStep(
  camera: THREE.Camera,
  target: THREE.Vector3,
  anchor: THREE.Vector3,
  dxPx: number,
  dyPx: number,
  viewportHeight: number,
  opts: { targetBounds?: PanBounds } = {}
): void {
  if (viewportHeight <= 0 || (!Number.isFinite(dxPx) && !Number.isFinite(dyPx))) return;
  if (Math.abs(dxPx) < 1e-4 && Math.abs(dyPx) < 1e-4) return;

  camera.updateMatrixWorld();
  camera.getWorldDirection(_panForward);
  _toAnchor.copy(anchor).sub(camera.position);
  const depth = Math.max(0.05, _toAnchor.dot(_panForward));

  let worldHeight = 0;
  if (camera instanceof THREE.PerspectiveCamera) {
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    worldHeight = 2 * depth * Math.tan(vFov * 0.5);
  } else if (camera instanceof THREE.OrthographicCamera) {
    worldHeight = (camera.top - camera.bottom) / Math.max(1e-4, camera.zoom);
  } else {
    worldHeight = depth;
  }

  const worldPerPx = worldHeight / viewportHeight;
  _panRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  _panUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();

  _panShift
    .copy(_panRight)
    .multiplyScalar(-dxPx * worldPerPx)
    .addScaledVector(_panUp, dyPx * worldPerPx);

  camera.position.add(_panShift);
  target.add(_panShift);

  if (opts.targetBounds) {
    const clampDelta = clampOrbitTarget(target, opts.targetBounds);
    camera.position.add(clampDelta);
  }

  camera.updateMatrixWorld();
}

export interface TouchPinchStepResult {
  appliedFactor: number;
  hitMinLimit: boolean;
  hitMaxLimit: boolean;
}

/**
 * Applies a single frame of mobile/tablet two-finger pinch-to-anchor zoom + pan:
 * keeps the exact 3D anatomy point under the fingers locked between them as the
 * user spreads, pinches, or glides their fingers across the screen.
 */
export function applyTouchPinchStep(
  camera: THREE.Camera,
  target: THREE.Vector3,
  anchor: THREE.Vector3,
  rawFactor: number,
  dxPx: number,
  dyPx: number,
  viewportHeight: number,
  opts: CursorZoomOptions = {}
): TouchPinchStepResult {
  const appliedFactor = applyCursorZoomStep(camera, target, anchor, rawFactor, opts);
  const hitMinLimit = rawFactor < 0.995 && appliedFactor > 0.998;
  const hitMaxLimit = rawFactor > 1.005 && appliedFactor < 1.002;

  applyPinchPanStep(camera, target, anchor, dxPx, dyPx, viewportHeight, {
    targetBounds: opts.targetBounds,
  });

  return { appliedFactor, hitMinLimit, hitMaxLimit };
}

export interface PinchHapticState {
  accumLogZoom: number;
  lastTickTs: number;
  lastLimitTs: number;
  limitEdge: "none" | "min" | "max";
}

export function createPinchHapticState(): PinchHapticState {
  return {
    accumLogZoom: 0,
    lastTickTs: 0,
    lastLimitTs: 0,
    limitEdge: "none",
  };
}

/**
 * Evaluates whether a pinch-zoom frame should emit a native-feeling tactile
 * detent tick (every ~17% cumulative magnification step) or a soft boundary
 * bump when hitting min/max zoom limits.
 */
export function evaluatePinchHaptic(
  state: PinchHapticState,
  appliedFactor: number,
  hitMinLimit: boolean,
  hitMaxLimit: boolean,
  nowMs: number
): "zoomTick" | "zoomLimit" | null {
  const LOG_STEP_THRESHOLD = 0.16;
  const TICK_COOLDOWN_MS = 65;
  const LIMIT_COOLDOWN_MS = 220;

  if (hitMinLimit || hitMaxLimit) {
    const edge: "min" | "max" = hitMinLimit ? "min" : "max";
    if (state.limitEdge !== edge && nowMs - state.lastLimitTs >= LIMIT_COOLDOWN_MS) {
      state.limitEdge = edge;
      state.lastLimitTs = nowMs;
      state.accumLogZoom = 0;
      return "zoomLimit";
    }
    return null;
  }

  state.limitEdge = "none";

  if (appliedFactor > 0 && Math.abs(appliedFactor - 1) > 1e-4) {
    state.accumLogZoom += Math.log(appliedFactor);
    if (Math.abs(state.accumLogZoom) >= LOG_STEP_THRESHOLD && nowMs - state.lastTickTs >= TICK_COOLDOWN_MS) {
      state.accumLogZoom = 0;
      state.lastTickTs = nowMs;
      return "zoomTick";
    }
  }

  return null;
}
