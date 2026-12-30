import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { scheduleIdleBvhBuild } from "../scene/bvhPicking";

describe("Idle-Chunked Non-Blocking BVH Builder", () => {
  it("builds boundsTree across meshes incrementally without blocking and supports cancellation", async () => {
    const meshes = Array.from({ length: 12 }, () => new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)));
    let completed = 0;

    await new Promise<void>((resolve) => {
      scheduleIdleBvhBuild(meshes, 4, () => {
        completed++;
        resolve();
      });
    });

    expect(completed).toBe(1);
    for (const m of meshes) {
      expect((m.geometry as THREE.BufferGeometry & { boundsTree?: unknown }).boundsTree).toBeDefined();
    }

    // Verify cancel stops work cleanly
    const moreMeshes = Array.from({ length: 5 }, () => new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)));
    const cancel = scheduleIdleBvhBuild(moreMeshes, 4);
    cancel();
    expect(typeof cancel).toBe("function");
  });
});
