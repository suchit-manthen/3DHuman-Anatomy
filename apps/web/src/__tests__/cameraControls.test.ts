import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  DEFAULT_PAN_BOUNDS,
  applyCursorZoomStep,
  clampOrbitTarget,
  computeCursorZoomAnchor,
  normalizeWheelDelta,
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
});
