import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MUSCLE_ATTACHMENTS } from "../data/muscleAttachments";
import {
  MUSCLE_INNERVATION,
  getMuscleInnervation,
  isLikelyMuscleStructure,
  resolveNerveTarget,
} from "../data/muscleInnervation";
import type { AtlasManifest } from "../data/types";
import { InspectorPanel } from "../components/InspectorPanel";
import { useAnatomyStore } from "../store/useAnatomyStore";

const TEST_MANIFEST: AtlasManifest = {
  version: 1,
  gender_model: "male",
  attribution: "Z-Anatomy",
  credit: "Z-Anatomy / BodyParts3D (DBCLS)",
  license: "CC-BY-SA-4.0",
  systems: [{ system: "nervous", organ_count: 2, load_on_start: false }],
  organs: [
    { organ_id: "axillary_nerve_l", name_en: "Axillary nerve (left)", ta2_latin: "Nervus axillaris", system: "nervous", mesh_file: "nervous_male.glb", node: "Axillary nerve.l", path: [] },
    { organ_id: "axillary_nerve_r", name_en: "Axillary nerve (right)", ta2_latin: "Nervus axillaris", system: "nervous", mesh_file: "nervous_male.glb", node: "Axillary nerve.r", path: [] },
  ],
};

describe("Muscle Innervation Catalog & UI", () => {
  afterEach(() => {
    cleanup();
    useAnatomyStore.setState({
      manifest: null,
      selectedOrganId: null,
      selectedInfo: null,
      focusRequestOrganId: null,
    });
  });

  it("matches every curated muscle attachment entry 1-to-1 with verified innervation", () => {
    const missing = Object.keys(MUSCLE_ATTACHMENTS).filter((k) => !MUSCLE_INNERVATION[k]);
    expect(missing).toEqual([]);
  });

  it("distinguishes spinal roots, dual innervation, and cranial nerves accurately", () => {
    const deltoid = getMuscleInnervation({
      organId: "deltoid_muscle_er",
      displayName: "Deltoid muscle (right)",
      system: "muscular",
    });
    expect(deltoid?.nerve).toBe("Axillary nerve");
    expect(deltoid?.roots).toBe("C5–C6");

    const fdp = getMuscleInnervation({
      organId: "flexor_digitorum_profundus_l",
      displayName: "Flexor digitorum profundus (left)",
      system: "muscular",
    });
    expect(fdp?.nerve).toMatch(/Median.*ulnar/i);
    expect(fdp?.details).toMatch(/anterior interosseous/i);

    const stylopharyngeus = getMuscleInnervation({
      organId: "stylopharyngeus_muscle_l",
      displayName: "Stylopharyngeus muscle (left)",
      system: "muscular",
    });
    expect(stylopharyngeus?.nerve).toMatch(/CN IX/);
    expect(stylopharyngeus?.roots).toMatch(/no spinal roots/i);

    const cricothyroid = getMuscleInnervation({
      organId: "straight_part_of_cricothyroid_muscle_r",
      displayName: "Straight part of cricothyroid muscle (right)",
      system: "muscular",
    });
    expect(cricothyroid?.nerve).toMatch(/superior laryngeal/i);

    // Non-muscle connective tissue returns null and is not flagged as a muscle
    expect(
      getMuscleInnervation({
        organId: "fascia_lata_r",
        displayName: "Fascia lata (right)",
        system: "muscular",
      })
    ).toBeNull();
    expect(
      isLikelyMuscleStructure({
        displayName: "Fascia lata (right)",
        path: ["Fascia"],
        system: "muscular",
      })
    ).toBe(false);
  });

  it("resolves same-side nerve meshes and renders clickable View Nerve button in Overview", () => {
    expect(resolveNerveTarget("axillary_nerve", TEST_MANIFEST, "right")?.organ_id).toBe("axillary_nerve_r");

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
        clinicalNotes: "IM injection site.",
        relations: [],
        fmaId: null,
        uberonId: null,
        sourceCredit: "Z-Anatomy",
        license: "CC-BY-SA-4.0",
        reviewStatus: "seed_reference",
      },
    });

    render(<InspectorPanel onAddedToFsrs={() => {}} />);
    expect(screen.getByText("Innervation")).toBeTruthy();
    expect(screen.getByText("Axillary nerve")).toBeTruthy();
    expect(screen.getByText("C5–C6")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /View Nerve/i }));
    expect(useAnatomyStore.getState().focusRequestOrganId?.organId).toBe("axillary_nerve_r");
  });

  it("explicitly marks unavailable innervation instead of guessing when a muscle entry is missing", () => {
    useAnatomyStore.setState({
      manifest: TEST_MANIFEST,
      selectedOrganId: "mystery_muscle_r",
      selectedInfo: {
        organId: "mystery_muscle_r",
        displayName: "Mystery muscle (right)",
        latinName: "",
        system: "muscular",
        laterality: "right",
        path: ["Other muscles"],
        classification: "Skeletal muscle",
        location: "Test",
        description: "Test",
        functionText: "Test",
        clinicalNotes: "Test",
        relations: [],
        fmaId: null,
        uberonId: null,
        sourceCredit: "Z-Anatomy",
        license: "CC-BY-SA-4.0",
        reviewStatus: "atlas_taxonomy",
      },
    });

    render(<InspectorPanel onAddedToFsrs={() => {}} />);
    expect(screen.getByText(/Verified innervation details are currently unavailable/i)).toBeTruthy();
  });
});
