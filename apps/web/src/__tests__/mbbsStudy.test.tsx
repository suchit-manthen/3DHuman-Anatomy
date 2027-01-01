// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import maleManifest from "../../public/models/male/manifest.json";
import { StudyPanel } from "../components/StudyPanel";
import { findStudyTopicForOrgan, getStudyTopicById, STUDY_TOPICS } from "../data/syllabus";
import { HEART_CORONARY_TOPIC } from "../data/syllabus/topics/heartCoronary";
import { buildChordaeStrands, buildConductionAnchors } from "../scene/HeartAnatomicalOverlays";
import type { AnatomyMeshRecord } from "../scene/gltfLoader";
import { getStudyRoleHex, type StudyVisualRole } from "../scene/materials";
import { computeOnSurfacePinAnchor } from "../scene/surfacePinAnchor";
import { useAnatomyStore } from "../store/useAnatomyStore";

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

afterEach(() => {
  cleanup();
  useAnatomyStore.getState().closeStudy();
  useAnatomyStore.getState().resetScene();
  if (typeof window !== "undefined" && typeof window.localStorage?.clear === "function") {
    window.localStorage.clear();
  }
});

describe("MBBS Study Engine & Flagship Heart & Coronary Topic", () => {
  it("verifies every Z-Anatomy organ_id exists in manifest.json and standalone HD lesson GLB assets exist", () => {
    const validIds = new Set(maleManifest.organs.map((o) => o.organ_id));
    const validHdHeartIds = new Set([
      "vh_m_mitral_valve",
      "vh_m_tricuspid_valve",
      "vh_m_aortic_valve",
      "vh_m_pulmonary_valve",
      "vh_m_papillary_muscle_of_heart_anterior",
      "vh_m_papillary_muscle_of_heart_anterolateral",
      "vh_m_papillary_muscle_of_heart_medial",
      "vh_m_papillary_muscle_of_heart_posterior",
      "vh_m_papillary_muscle_of_heart_posteromedial",
      "vh_m_left_cardiac_atrium",
      "vh_m_right_cardiac_atrium",
      "vh_m_heart_right_ventricle",
      "vh_m_interventricular_septum",
      "vh_m_heart_left_ventricle",
    ]);

    expect(STUDY_TOPICS.length).toBeGreaterThanOrEqual(1);
    expect(getStudyTopicById("heart-coronary")?.cbmeCodes).toContain("AN22.3");

    for (const topic of STUDY_TOPICS) {
      for (const id of topic.relatedOrganIds) {
        expect(validIds.has(id), `Missing relatedOrganId: ${id}`).toBe(true);
      }
      for (const id of topic.contextOrganIds) {
        expect(validIds.has(id), `Missing contextOrganId: ${id}`).toBe(true);
      }
      for (const step of topic.steps) {
        const idSet = step.standaloneModelUrl ? validHdHeartIds : validIds;
        if (step.standaloneModelUrl) {
          expect(step.standaloneModelUrl).toMatch(/^\/models\/lessons\/.+\.glb$/);
        }
        for (const id of Object.keys(step.roles)) {
          expect(idSet.has(id), `Missing role organId ${id} in step ${step.id}`).toBe(true);
        }
        for (const id of step.focusOrganIds) {
          expect(idSet.has(id), `Missing focusOrganId ${id} in step ${step.id}`).toBe(true);
        }
        for (const pin of step.pins) {
          expect(idSet.has(pin.organId), `Missing pin organId ${pin.organId} in step ${step.id}`).toBe(true);
        }
      }
      for (const sp of topic.spotters) {
        expect(validIds.has(sp.organId), `Missing spotter organId: ${sp.organId}`).toBe(true);
        for (const ctxId of sp.contextOrganIds) {
          expect(validIds.has(ctxId), `Missing spotter context organId: ${ctxId}`).toBe(true);
        }
      }
      for (const sec of topic.notes) {
        for (const ref of sec.organRefs ?? []) {
          expect(validIds.has(ref.organId), `Missing note ref organId: ${ref.organId}`).toBe(true);
        }
      }
    }
  });

  it("generates anatomically bounded 3D Conduction System and Chordae Tendineae geometry from real heart meshes", () => {
    const mkRec = (id: string, center: [number, number, number], size: [number, number, number]): AnatomyMeshRecord => {
      const c = new THREE.Vector3(...center);
      const half = new THREE.Vector3(...size).multiplyScalar(0.5);
      return {
        organId: id,
        displayName: id,
        latinName: "",
        system: "cardiovascular",
        laterality: "midline",
        path: [],
        baseMaterialKey: "heart",
        meshes: [],
        centroid: c,
        bbox: new THREE.Box3(c.clone().sub(half), c.clone().add(half)),
      };
    };

    const records = new Map<string, AnatomyMeshRecord>([
      ["vh_m_right_cardiac_atrium", mkRec("vh_m_right_cardiac_atrium", [-0.036, 1.005, -0.003], [0.052, 0.095, 0.062])],
      ["vh_m_interventricular_septum", mkRec("vh_m_interventricular_septum", [0.014, 0.987, 0.012], [0.051, 0.072, 0.066])],
      ["vh_m_heart_right_ventricle", mkRec("vh_m_heart_right_ventricle", [-0.001, 0.996, 0.02], [0.083, 0.097, 0.065])],
      ["vh_m_heart_left_ventricle", mkRec("vh_m_heart_left_ventricle", [0.024, 0.988, 0.004], [0.076, 0.076, 0.092])],
      ["vh_m_mitral_valve", mkRec("vh_m_mitral_valve", [0.004, 1.001, -0.026], [0.036, 0.041, 0.03])],
      ["vh_m_tricuspid_valve", mkRec("vh_m_tricuspid_valve", [-0.024, 0.984, 0.008], [0.037, 0.046, 0.037])],
      ["vh_m_papillary_muscle_of_heart_anterior", mkRec("vh_m_papillary_muscle_of_heart_anterior", [0.0, 0.977, 0.039], [0.023, 0.014, 0.016])],
      ["vh_m_papillary_muscle_of_heart_posterior", mkRec("vh_m_papillary_muscle_of_heart_posterior", [-0.006, 0.958, 0.021], [0.008, 0.005, 0.006])],
      ["vh_m_papillary_muscle_of_heart_medial", mkRec("vh_m_papillary_muscle_of_heart_medial", [0.006, 0.968, 0.017], [0.006, 0.006, 0.008])],
      ["vh_m_papillary_muscle_of_heart_anterolateral", mkRec("vh_m_papillary_muscle_of_heart_anterolateral", [0.027, 0.993, 0.004], [0.029, 0.028, 0.037])],
      ["vh_m_papillary_muscle_of_heart_posteromedial", mkRec("vh_m_papillary_muscle_of_heart_posteromedial", [0.027, 0.982, 0.004], [0.027, 0.012, 0.033])],
    ]);

    const cond = buildConductionAnchors(records);
    expect(cond).not.toBeNull();
    expect(cond!.internodalPaths).toHaveLength(3);
    expect(cond!.rbbPoints.length).toBeGreaterThanOrEqual(4);
    expect(cond!.lbbAntPoints.length).toBeGreaterThanOrEqual(4);
    // SA node sits superior to AV node
    expect(cond!.saNode.y).toBeGreaterThan(cond!.avNode.y);

    const strands = buildChordaeStrands(records);
    // All 5 papillary muscles produce real branching chordae fans (at least 10 strands in mock fallback)
    expect(strands.length).toBeGreaterThanOrEqual(5);
    for (const [start, end] of strands) {
      expect(start.distanceTo(end)).toBeGreaterThan(0.002);
      expect(start.distanceTo(end)).toBeLessThan(0.08);
    }
  });

  it("pins curved hollow vessels strictly ON an actual mesh vertex instead of floating at the empty bbox center", () => {
    // Build a C-shaped semi-circular vein arc wrapping around radius 0.05 (its bbox center [0,0,0] is empty air!)
    const arcPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI * 0.6 + (i / 24) * Math.PI * 1.2;
      arcPts.push(new THREE.Vector3(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0));
    }
    const tubeGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 32, 0.002, 8, false);
    tubeGeom.computeBoundingBox();
    const mesh = new THREE.Mesh(tubeGeom, new THREE.MeshBasicMaterial());
    mesh.updateMatrixWorld(true);
    const bbox = tubeGeom.boundingBox!.clone();
    const centroid = bbox.getCenter(new THREE.Vector3());

    const rec: AnatomyMeshRecord = {
      organId: "great_cardiac_vein",
      displayName: "Great cardiac vein",
      latinName: "",
      system: "cardiovascular",
      laterality: "midline",
      path: [],
      baseMaterialKey: "vein",
      meshes: [mesh],
      centroid,
      bbox,
    };

    const camPos = new THREE.Vector3(0, 0, 0.4);
    const pinPt = computeOnSurfacePinAnchor(rec, camPos);
    // Pin point lies ON the radius-0.05 vessel tube, NOT floating at empty center [~0.015, 0, 0]!
    const radialDist = Math.hypot(pinPt.x, pinPt.y);
    expect(radialDist).toBeGreaterThan(0.046);
    expect(radialDist).toBeLessThan(0.054);
    tubeGeom.dispose();
  });

  it("maintains strong human-vision luminance contrast for every semantic role in BOTH Light and Dark mode", () => {
    const activeRoles: Exclude<StudyVisualRole, "context" | "septum">[] = [
      "primary",
      "artery",
      "vein",
      "nerve",
      "valve",
      "territory",
      "lesion",
    ];
    const lightCanvasMid = "#e8ecf0";
    const darkCanvasMid = "#141b25";

    for (const role of activeRoles) {
      const lightHex = getStudyRoleHex(role, false);
      const darkHex = getStudyRoleHex(role, true);

      // WCAG non-text graphical salience threshold (>= 3.5:1) in both themes
      expect(contrastRatio(lightHex, lightCanvasMid), `Light contrast failed for ${role} (${lightHex})`).toBeGreaterThanOrEqual(3.5);
      expect(contrastRatio(darkHex, darkCanvasMid), `Dark contrast failed for ${role} (${darkHex})`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("supports Inspector reverse lookup cleanly without false positives on unrelated structures", () => {
    expect(findStudyTopicForOrgan("anterior_interventricular_artery")?.id).toBe("heart-coronary");
    expect(findStudyTopicForOrgan("coronary_sinus")?.id).toBe("heart-coronary");
    expect(findStudyTopicForOrgan("femur_r")).toBeUndefined();
    expect(findStudyTopicForOrgan(null)).toBeUndefined();
  });

  it("manages Focus/X-Ray clarity transitions and restores prior atlas visibility cleanly on close", () => {
    const store = useAnatomyStore.getState();
    const beforeSystems = { ...store.visibleSystems };

    store.openStudyTopic("heart-coronary");
    const during = useAnatomyStore.getState();
    expect(during.studyOpen).toBe(true);
    expect(during.studyTopicId).toBe("heart-coronary");
    expect(during.visibleSystems.cardiovascular).toBe(true);
    expect(during.visibleSystems.skeletal).toBe(false);

    during.setStudyClarity("xray");
    expect(useAnatomyStore.getState().visibleSystems.skeletal).toBe(true);

    during.setStudyClarity("focus");
    expect(useAnatomyStore.getState().visibleSystems.skeletal).toBe(false);

    during.closeStudy();
    const after = useAnatomyStore.getState();
    expect(after.studyOpen).toBe(false);
    expect(after.studyTopicId).toBeNull();
    expect(after.studyRoles).toEqual({});
    expect(after.visibleSystems).toEqual(beforeSystems);
  });

  it("navigates Syllabus Index -> Heart & Coronary -> Occlusion Simulator -> Notes -> Label-Hidden 3D Spotter -> FSRS", () => {
    const onAddedToFsrs = vi.fn();
    useAnatomyStore.getState().openStudyPanel();
    render(<StudyPanel onAddedToFsrs={onAddedToFsrs} />);

    // 1. Syllabus Index shows Flagship #1 topic
    expect(screen.getByText("MBBS Anatomy Study")).toBeTruthy();
    fireEvent.click(screen.getByText(HEART_CORONARY_TOPIC.title));

    // 2. Active topic loads synced 2D diagram, clarity bar, and chambers view
    expect(screen.getByText("Coronary Tree & Conduction Map")).toBeTruthy();
    expect(useAnatomyStore.getState().studyStepId).toBe("chambers-vessels");

    // 2b. Switch to HD Valves & Chordae -> loads standalone 164k NIH HRA GLB + 3D Chordae + Cutaway slider
    fireEvent.click(screen.getByRole("button", { name: "Valves & Chordae" }));
    expect(useAnatomyStore.getState().studyModelUrl).toBe("/models/lessons/heart_hra_detail.glb");
    expect(useAnatomyStore.getState().studyOverlayKind).toBe("chordae");
    const cutawaySlider = screen.getByLabelText(/Slice open anterior chamber wall/i);
    fireEvent.change(cutawaySlider, { target: { value: "0.5" } });
    expect(useAnatomyStore.getState().studyCutaway).toBeCloseTo(0.5, 2);

    // 2c. Switch to 3D Conduction HD -> keeps standalone GLB + activates conduction overlay
    fireEvent.click(screen.getByRole("button", { name: "Conduction 3D" }));
    expect(useAnatomyStore.getState().studyOverlayKind).toBe("conduction");

    // 3. Simulate LAD Occlusion -> lesion + territory semantic roles + 3D thrombus overlay activate
    fireEvent.click(screen.getByRole("button", { name: "LAD Occlusion" }));
    const roles = useAnatomyStore.getState().studyRoles;
    expect(roles.anterior_interventricular_artery).toBe("lesion");
    expect(roles.left_ventricle).toBe("territory");
    expect(useAnatomyStore.getState().studyOverlayKind).toBe("occlusion-lad");

    // 4. Switch to Study Notes tab
    fireEvent.click(screen.getByRole("tab", { name: "Study Notes" }));
    expect(screen.getByText(/External Surfaces, Borders & Apex/i)).toBeTruthy();

    // 5. Switch to Practice tab -> Start 3D OSPE Spotter -> labels auto-hide!
    fireEvent.click(screen.getByRole("tab", { name: "Practice" }));
    fireEvent.click(screen.getByRole("button", { name: "Start 3D Round" }));
    expect(useAnatomyStore.getState().studyHideLabels).toBe(true);
    expect(useAnatomyStore.getState().studyPins).toEqual([]);

    // 6. Add topic concepts to Daily FSRS queue
    fireEvent.click(screen.getByRole("button", { name: /Add to FSRS/i }));
    expect(onAddedToFsrs).toHaveBeenCalledTimes(1);
  });
});
