import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  DEFAULT_PAN_BOUNDS,
  applyCursorZoomStep,
  applyTouchPinchStep,
  clampOrbitTarget,
  computeCursorZoomAnchor,
  computePinchMetrics,
  createPinchHapticState,
  evaluatePinchHaptic,
  normalizeWheelDelta,
  pinchDistanceRatioToZoomFactor,
  wheelDeltaToZoomFactor,
} from "../scene/cameraControls";

function makeCamera(pos: [number, number, number], target: [number, number, number]) {
  const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.01, 25);
  cam.position.set(...pos);
  cam.lookAt(...target);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

describe("Cursor-Anchored Zoom & Camera Movement Controls", () => {
  it("keeps the exact skull 3D point pinned under the cursor pixel when zooming IN", () => {
    // Camera looking at the pelvis [0, 0.86, 0.01] from z = 3.16
    const target = new THREE.Vector3(0, 0.86, 0.01);
    const cam = makeCamera([0, 0.9, 3.16], [0, 0.86, 0.01]);
    const skullPoint = new THREE.Vector3(0.02, 1.56, 0.06);

    const beforeNdc = skullPoint.clone().project(cam);

    // Zoom IN strongly (0.55x distance) anchored on the skull under the cursor
    const applied = applyCursorZoomStep(cam, target, skullPoint, 0.55, {
      minDistance: 0.12,
      maxDistance: 5.5,
      minSurfaceDistance: 0.06,
      hitSurface: true,
    });
    cam.lookAt(target);
    cam.updateMatrixWorld(true);

    const afterNdc = skullPoint.clone().project(cam);

    expect(applied).toBeCloseTo(0.55, 4);
    // Exact screen pixel invariance: skull stays glued right under cursor!
    expect(afterNdc.x).toBeCloseTo(beforeNdc.x, 4);
    expect(afterNdc.y).toBeCloseTo(beforeNdc.y, 4);
    // Target naturally glides up toward the skull (not stuck at pelvis y=0.86)
    expect(target.y).toBeGreaterThan(1.1);
    // Camera moved significantly closer to the skull
    expect(cam.position.distanceTo(skullPoint)).toBeLessThan(2.0);
  });

  it("keeps the exact rib/skull 3D point pinned under the cursor pixel when zooming OUT", () => {
    const target = new THREE.Vector3(0, 0.86, 0.01);
    const cam = makeCamera([0.1, 1.15, 2.0], [0, 0.86, 0.01]);
    const ribPoint = new THREE.Vector3(-0.11, 1.32, 0.09);

    const beforeNdc = ribPoint.clone().project(cam);

    // Zoom OUT (1.45x distance) anchored on the rib under the cursor
    const applied = applyCursorZoomStep(cam, target, ribPoint, 1.45, {
      minDistance: 0.12,
      maxDistance: 5.5,
      minSurfaceDistance: 0.06,
      hitSurface: true,
    });
    cam.lookAt(target);
    cam.updateMatrixWorld(true);

    const afterNdc = ribPoint.clone().project(cam);

    expect(applied).toBeCloseTo(1.45, 4);
    expect(afterNdc.x).toBeCloseTo(beforeNdc.x, 4);
    expect(afterNdc.y).toBeCloseTo(beforeNdc.y, 4);
    expect(cam.position.distanceTo(ribPoint)).toBeGreaterThan(2.5);
  });

  it("raycasts visible anatomy surface for zoom anchor and falls back to camera-facing target plane on empty air", () => {
    const target = new THREE.Vector3(0, 0.86, 0.01);
    const cam = makeCamera([0, 0.9, 3.0], [0, 0.86, 0.01]);

    // Real mesh sitting up at skull height
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.2), new THREE.MeshBasicMaterial());
    skull.position.set(0, 1.56, 0.04);
    skull.updateMatrixWorld(true);

    const skullNdc = new THREE.Vector3(0, 1.56, 0.14).project(cam);
    const hit = computeCursorZoomAnchor(new THREE.Vector2(skullNdc.x, skullNdc.y), cam, [skull], target);
    expect(hit.hitMesh).toBe(true);
    expect(hit.point.y).toBeCloseTo(1.56, 2);

    // Empty background air high above the right shoulder still anchors near upper body, NOT pelvis center
    const miss = computeCursorZoomAnchor(new THREE.Vector2(0.55, 0.65), cam, [skull], target);
    expect(miss.hitMesh).toBe(false);
    expect(miss.point.y).toBeGreaterThan(1.3);
    expect(miss.point.x).toBeGreaterThan(0.5);
  });

  it("normalizes mouse wheel, Firefox line mode, page mode, and trackpad pinch deltas smoothly", () => {
    expect(normalizeWheelDelta(-100, 0)).toBe(-100);
    expect(normalizeWheelDelta(-3, 1)).toBe(-96);
    expect(normalizeWheelDelta(1, 2)).toBe(220); // page mode clamped safely to max step 220
    // Trackpad micro-scroll moves less than a full mouse wheel notch
    const tiny = wheelDeltaToZoomFactor(-6, 0);
    const notch = wheelDeltaToZoomFactor(-100, 0);
    expect(tiny).toBeLessThan(1);
    expect(notch).toBeLessThan(tiny);
    // Zoom out factor > 1, symmetric inverse with zoom in
    const out = wheelDeltaToZoomFactor(100, 0);
    expect(out * notch).toBeCloseTo(1, 4);
    // Trackpad pinch (ctrlKey) zooms meaningfully even with small deltaY
    const pinch = wheelDeltaToZoomFactor(-8, 0, true);
    expect(pinch).toBeLessThan(tiny);
  });

  it("prevents clipping through anatomy surface on deep zoom-in while allowing zoom-out to escape", () => {
    const target = new THREE.Vector3(0, 1.56, 0);
    const cam = makeCamera([0, 1.56, 0.14], [0, 1.56, 0]);
    const surface = new THREE.Vector3(0, 1.56, 0.08);

    // Zooming way IN stops cleanly at minSurfaceDistance
    applyCursorZoomStep(cam, target, surface, 0.2, {
      minDistance: 0.1,
      maxDistance: 5.5,
      minSurfaceDistance: 0.055,
      hitSurface: true,
    });
    expect(cam.position.distanceTo(surface)).toBeGreaterThanOrEqual(0.0549);

    // Zooming OUT immediately escapes cleanly
    const distBefore = cam.position.distanceTo(surface);
    applyCursorZoomStep(cam, target, surface, 1.5, {
      minDistance: 0.1,
      maxDistance: 5.5,
      minSurfaceDistance: 0.055,
      hitSurface: true,
    });
    expect(cam.position.distanceTo(surface)).toBeGreaterThan(distBefore);
  });

  it("clamps runaway pan targets inside safe anatomical bounds", () => {
    const lost = new THREE.Vector3(12, 99, -40);
    clampOrbitTarget(lost, DEFAULT_PAN_BOUNDS);
    expect(lost.x).toBeLessThanOrEqual(DEFAULT_PAN_BOUNDS.max.x);
    expect(lost.y).toBeLessThanOrEqual(DEFAULT_PAN_BOUNDS.max.y);
    expect(lost.z).toBeGreaterThanOrEqual(DEFAULT_PAN_BOUNDS.min.z);
  });

  it("computes two-finger pinch midpoint, span, and symmetric zoom factors cleanly", () => {
    const m = computePinchMetrics({ x: 100, y: 200 }, { x: 160, y: 280 });
    expect(m.midX).toBe(130);
    expect(m.midY).toBe(240);
    expect(m.distance).toBeCloseTo(100, 4);

    // Spreading fingers apart zooms IN (< 1); pinching together zooms OUT (> 1)
    const spread = pinchDistanceRatioToZoomFactor(100, 125);
    const pinch = pinchDistanceRatioToZoomFactor(125, 100);
    expect(spread).toBeCloseTo(0.8, 4);
    expect(pinch).toBeCloseTo(1.25, 4);
    expect(spread * pinch).toBeCloseTo(1, 4);

    // Sub-pixel jitter and overlapping fingers (< 8px) stay stable at 1
    expect(pinchDistanceRatioToZoomFactor(100, 100.1)).toBe(1);
    expect(pinchDistanceRatioToZoomFactor(4, 20)).toBe(1);
  });

  it("keeps the 3D anatomy point glued to the moving two-finger midpoint during simultaneous pinch + pan", () => {
    const viewportW = 390;
    const viewportH = 844;
    const cam = new THREE.PerspectiveCamera(35, viewportW / viewportH, 0.01, 25);
    const target = new THREE.Vector3(0, 0.72, 0.01);
    cam.position.set(0.15, 0.84, 3.74);
    cam.lookAt(target);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    // Skull point near top of mobile screen
    const skullPoint = new THREE.Vector3(0.01, 1.58, 0.06);
    const beforeNdc = skullPoint.clone().project(cam);
    const beforePxX = (beforeNdc.x * 0.5 + 0.5) * viewportW;
    const beforePxY = (-beforeNdc.y * 0.5 + 0.5) * viewportH;

    // User spreads fingers (0.72x distance) AND slides both fingers +24px right, +36px down
    const dxPx = 24;
    const dyPx = 36;
    const res = applyTouchPinchStep(cam, target, skullPoint, 0.72, dxPx, dyPx, viewportH, {
      minDistance: 0.1,
      maxDistance: 5.4,
      minSurfaceDistance: 0.055,
      hitSurface: true,
    });
    cam.lookAt(target);
    cam.updateMatrixWorld(true);

    const afterNdc = skullPoint.clone().project(cam);
    const afterPxX = (afterNdc.x * 0.5 + 0.5) * viewportW;
    const afterPxY = (-afterNdc.y * 0.5 + 0.5) * viewportH;

    expect(res.appliedFactor).toBeCloseTo(0.72, 4);
    expect(res.hitMinLimit).toBe(false);
    expect(res.hitMaxLimit).toBe(false);
    // Exact sub-pixel finger tracking: skull moves to exact new midpoint!
    expect(afterPxX).toBeCloseTo(beforePxX + dxPx, 1);
    expect(afterPxY).toBeCloseTo(beforePxY + dyPx, 1);
    // Target glides up toward skull so 1-finger orbit afterward pivots smoothly around skull
    expect(target.y).toBeGreaterThan(0.95);
  });

  it("emits throttled detent ticks during pinch zoom and boundary bumps at zoom limits", () => {
    const state = createPinchHapticState();

    // Small cumulative zoom below threshold -> silent
    expect(evaluatePinchHaptic(state, 0.94, false, false, 100)).toBeNull();
    // Crossing ~17% cumulative magnification after cooldown -> zoomTick
    expect(evaluatePinchHaptic(state, 0.88, false, false, 180)).toBe("zoomTick");
    // Rapid next frame inside 65ms cooldown -> throttled
    expect(evaluatePinchHaptic(state, 0.75, false, false, 200)).toBeNull();
    // After cooldown -> next zoomTick
    expect(evaluatePinchHaptic(state, 0.98, false, false, 280)).toBe("zoomTick");

    // Hitting min zoom limit triggers zoomLimit once, not repeatedly
    expect(evaluatePinchHaptic(state, 1, true, false, 400)).toBe("zoomLimit");
    expect(evaluatePinchHaptic(state, 1, true, false, 700)).toBeNull();

    // Reversing direction clears the limit edge so hitting max limit later fires cleanly
    expect(evaluatePinchHaptic(state, 1.05, false, false, 760)).toBeNull();
    expect(evaluatePinchHaptic(state, 1, false, true, 1000)).toBe("zoomLimit");
  });
});
