import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  MUSCLE_ATTACHMENTS,
  getMuscleAttachment,
  normalizeMuscleBaseKey,
  resolveBoneTarget,
  tokenizeAttachmentLinks,
} from "../data/muscleAttachments";
import type { AtlasManifest } from "../data/types";
import { InspectorPanel } from "../components/InspectorPanel";
import { useAnatomyStore } from "../store/useAnatomyStore";

const TEST_MANIFEST: AtlasManifest = {
  version: 1,
  gender_model: "male",
  attribution: "Z-Anatomy",
  credit: "Z-Anatomy / BodyParts3D (DBCLS)",
  license: "CC-BY-SA-4.0",
  systems: [{ system: "skeletal", organ_count: 6, load_on_start: true }],
  organs: [
    { organ_id: "clavicle_l", name_en: "Clavicle (left)", ta2_latin: "Clavicula", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Clavicle.l", path: [] },
    { organ_id: "clavicle_r", name_en: "Clavicle (right)", ta2_latin: "Clavicula", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Clavicle.r", path: [] },
    { organ_id: "scapula_l", name_en: "Scapula (left)", ta2_latin: "Scapula", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Scapula.l", path: [] },
    { organ_id: "scapula_r", name_en: "Scapula (right)", ta2_latin: "Scapula", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Scapula.r", path: [] },
    { organ_id: "humerus_l", name_en: "Humerus (left)", ta2_latin: "Humerus", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Humerus.l", path: [] },
    { organ_id: "humerus_r", name_en: "Humerus (right)", ta2_latin: "Humerus", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Humerus.r", path: [] },
  ],
};

describe("Muscle Origin & Insertion Attachment Catalog", () => {
  afterEach(() => {
    cleanup();
    useAnatomyStore.setState({
      manifest: null,
      selectedOrganId: null,
      selectedInfo: null,
      focusRequestOrganId: null,
    });
  });

  it("provides anatomically accurate landmarks for Deltoid and distinguishes Deltoid lower lip vs Trapezius upper lip", () => {
    const deltoid = getMuscleAttachment({
      organId: "deltoid_muscle_r",
      displayName: "Deltoid muscle (right)",
      system: "muscular",
    });
    expect(deltoid).not.toBeNull();
    expect(deltoid!.origin.toLowerCase()).toContain("lateral one-third of the clavicle");
    expect(deltoid!.origin.toLowerCase()).toContain("lower lip");
    expect(deltoid!.insertion.toLowerCase()).toContain("deltoid tuberosity");
    expect(deltoid!.insertion.toLowerCase()).toContain("lateral surface");

    const trap = getMuscleAttachment({
      organId: "transverse_part_of_trapezius_muscle_l",
      displayName: "Transverse part of trapezius muscle (left)",
      system: "muscular",
    });
    expect(trap).not.toBeNull();
    expect(trap!.insertion.toLowerCase()).toContain("upper lip");
  });

  it("matches Z-Anatomy fallback origin/insertion/parenthesized names and returns null for non-muscle fascia", () => {
    expect(
      normalizeMuscleBaseKey(
        "abdominal_part_of_pectoralis_major_muscle_l",
        "Abdominal part of pectoralis major muscle (left)"
      )
    ).toBe("abdominal_part_of_pectoralis_major_muscle");
    expect(
      getMuscleAttachment({
        organId: "diaphragm_o1r",
        displayName: "Diaphragm (origin, right)",
        system: "muscular",
      })
    ).not.toBeNull();

    // Non-muscle connective structures must NOT get guessed attachments
    expect(
      getMuscleAttachment({
        organId: "fascia_lata_r",
        displayName: "Fascia lata (right)",
        system: "muscular",
      })
    ).toBeNull();
    expect(Object.keys(MUSCLE_ATTACHMENTS).length).toBeGreaterThanOrEqual(230);
  });

  it("resolves clickable bone links to the matching side (left/right) and prefers longest phrase match", () => {
    const rightHumerus = resolveBoneTarget({ label: "humerus", organId: "humerus" }, TEST_MANIFEST, "right");
    expect(rightHumerus?.organ_id).toBe("humerus_r");

    const leftClavicle = resolveBoneTarget({ label: "clavicle", organId: "clavicle" }, TEST_MANIFEST, "left");
    expect(leftClavicle?.organ_id).toBe("clavicle_l");

    const segs = tokenizeAttachmentLinks("crest of the spine of the scapula.", [
      { label: "scapula", organId: "scapula" },
      { label: "spine of the scapula", organId: "scapula" },
    ]);
    const linkSeg = segs.find((s) => s.kind === "link");
    expect(linkSeg?.text).toBe("spine of the scapula");
  });

  it("renders detailed Origin & Insertion with clickable same-side bone links inside Inspector Relations tab", () => {
    useAnatomyStore.setState({
      manifest: TEST_MANIFEST,
      selectedOrganId: "deltoid_muscle_r",
      selectedInfo: {
        organId: "deltoid_muscle_r",
        displayName: "Deltoid muscle (right)",
        latinName: "Musculus deltoideus",
        system: "muscular",
        laterality: "right",
        path: ["Muscular system of upper limb"],
        classification: "Skeletal muscle",
        location: "Caps the glenohumeral joint.",
        description: "Thick multipennate triangular muscle.",
        functionText: "Abducts the arm.",
        clinicalNotes: "Axillary nerve (C5–C6).",
        relations: [{ targetSlug: "humerus", type: "insertion_at" }],
        fmaId: null,
        uberonId: null,
        sourceCredit: "Z-Anatomy",
        license: "CC-BY-SA-4.0",
        reviewStatus: "seed_reference",
      },
    });

    render(<InspectorPanel onAddedToFsrs={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "relations" }));

    expect(screen.getByText("Muscle Attachments")).toBeTruthy();
    expect(screen.getByText("Origin")).toBeTruthy();
    expect(screen.getByText("Insertion")).toBeTruthy();

    // Clicking inline bone link "humerus" focuses humerus_r (matching right deltoid)
    fireEvent.click(screen.getByRole("button", { name: "humerus" }));
    expect(useAnatomyStore.getState().focusRequestOrganId?.organId).toBe("humerus_r");

    // Clicking chip "Clavicle (right)" focuses clavicle_r
    fireEvent.click(screen.getByRole("button", { name: /Clavicle \(right\)/i }));
    expect(useAnatomyStore.getState().focusRequestOrganId?.organId).toBe("clavicle_r");
  });
});
