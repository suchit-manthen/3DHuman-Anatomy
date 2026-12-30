import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { isObjectTreeVisible } from "../scene/cameraControls";
import {
  createFallbackManifestOrgan,
  evaluateTapGesture,
  formatFallbackOrganName,
} from "../scene/touchPicking";

describe("Touch & Mouse Tap Detection", () => {
  it("accepts finger taps with natural 12px thumb roll and touch button -1 or undefined", () => {
    const start = { x: 100, y: 200, ts: 1000, pointerId: 2, pointerType: "touch", button: 0 };
    expect(
      evaluateTapGesture(start, { x: 110, y: 207, ts: 1160, pointerId: 2, pointerType: "touch", button: -1 }, false)
    ).toBe(true);
    expect(
      evaluateTapGesture(start, { x: 108, y: 210, ts: 1180, pointerId: 2, pointerType: "touch" }, false)
    ).toBe(true);
  });

  it("rejects touch orbit drags, multi-touch pinches, long presses, and mismatched pointers", () => {
    const start = { x: 100, y: 200, ts: 1000, pointerId: 1, pointerType: "touch" };
    // Orbit drag (> 18px)
    expect(
      evaluateTapGesture(start, { x: 125, y: 200, ts: 1150, pointerId: 1, pointerType: "touch" }, false)
    ).toBe(false);
    // Two-finger pinch
    expect(
      evaluateTapGesture(start, { x: 102, y: 202, ts: 1150, pointerId: 1, pointerType: "touch" }, true)
    ).toBe(false);
    // Long press (> 650ms)
    expect(
      evaluateTapGesture(start, { x: 102, y: 202, ts: 1700, pointerId: 1, pointerType: "touch" }, false)
    ).toBe(false);
    // Mismatched pointerId
    expect(
      evaluateTapGesture(start, { x: 102, y: 202, ts: 1120, pointerId: 3, pointerType: "touch" }, false)
    ).toBe(false);
  });

  it("requires button 0 and tight slop for mouse clicks", () => {
    const start = { x: 100, y: 200, ts: 1000, pointerId: 1, pointerType: "mouse", button: 0 };
    expect(
      evaluateTapGesture(start, { x: 104, y: 203, ts: 1140, pointerId: 1, pointerType: "mouse", button: 0 }, false)
    ).toBe(true);
    expect(
      evaluateTapGesture(start, { x: 100, y: 200, ts: 1140, pointerId: 1, pointerType: "mouse", button: 2 }, false)
    ).toBe(false);
    expect(
      evaluateTapGesture(start, { x: 112, y: 200, ts: 1140, pointerId: 1, pointerType: "mouse", button: 0 }, false)
    ).toBe(false);
  });
});

describe("Fallback Naming for Unmatched Z-Anatomy Meshes", () => {
  it("cleans parenthesized names, leading spaces, and side/origin/insertion suffixes", () => {
    expect(formatFallbackOrganName("(Abdominal part of pectoralis major muscle).l")).toBe(
      "Abdominal part of pectoralis major muscle (left)"
    );
    expect(formatFallbackOrganName("(Abdominal part of pectoralis major muscle).or")).toBe(
      "Abdominal part of pectoralis major muscle (origin, right)"
    );
    expect(formatFallbackOrganName("Adductor pollicis.e1l")).toBe(
      "Adductor pollicis (insertion, left)"
    );
    expect(formatFallbackOrganName("Diaphragm.o1r")).toBe("Diaphragm (origin, right)");
    expect(formatFallbackOrganName(" Posterior transverse collateral sulcus.l")).toBe(
      "Posterior transverse collateral sulcus (left)"
    );
  });

  it("synthesizes a selectable ManifestOrgan preserving system and node name", () => {
    const org = createFallbackManifestOrgan(
      "abdominal_part_of_pectoralis_major_muscle_l",
      "(Abdominal part of pectoralis major muscle).l",
      "muscular",
      "(Abdominal part of pectoralis major muscle).l"
    );
    expect(org.system).toBe("muscular");
    expect(org.name_en).toBe("Abdominal part of pectoralis major muscle (left)");
  });

  it("ignores child meshes inside hidden parent system groups", () => {
    const systemGroup = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    mesh.visible = true;
    systemGroup.add(mesh);

    expect(isObjectTreeVisible(mesh)).toBe(true);
    systemGroup.visible = false;
    expect(isObjectTreeVisible(mesh)).toBe(false);
  });
});
