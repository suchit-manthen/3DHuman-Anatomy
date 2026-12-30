import { describe, expect, it } from "vitest";
import type { AtlasManifest } from "../data/types";
import maleManifestJson from "../../public/models/male/manifest.json";
import femaleHraManifestJson from "../../public/models/female/manifest_female.json";
import { buildCompleteFemaleManifest } from "../scene/femaleComposite";
import { SYSTEM_PROCESSES, resolveProcessSlideTargets } from "../data/systemProcesses";
import { useAnatomyStore } from "../store/useAnatomyStore";

const maleManifest = maleManifestJson as unknown as AtlasManifest;
const femaleHraManifest = femaleHraManifestJson as unknown as AtlasManifest;
const completeFemaleManifest = buildCompleteFemaleManifest(femaleHraManifest, maleManifest);

describe("Interactive System Process Slideshows", () => {
  it("leads with Respiratory (6 stages) plus Cardiovascular, Digestive, Nervous, Renal, and Female Reproductive", () => {
    expect(SYSTEM_PROCESSES[0].id).toBe("respiratory");
    expect(SYSTEM_PROCESSES[0].slides.length).toBe(6);
    const ids = SYSTEM_PROCESSES.map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining(["respiratory", "cardiovascular", "digestive", "nervous", "renal", "female-reproductive"])
    );
  });

  it("maps every slide to real verified organ IDs in the active manifests", () => {
    const maleIds = new Set(maleManifest.organs.map((o) => o.organ_id));
    const femaleIds = new Set(completeFemaleManifest.organs.map((o) => o.organ_id));

    for (const deck of SYSTEM_PROCESSES) {
      for (const slide of deck.slides) {
        if (deck.preferredSex !== "female") {
          const maleTargets = resolveProcessSlideTargets(slide, "male");
          expect(maleIds.has(maleTargets.focusOrganId), `Missing male organ ${maleTargets.focusOrganId} in ${deck.id}/${slide.id}`).toBe(true);
          for (const h of maleTargets.highlightOrganIds) {
            expect(maleIds.has(h), `Missing male highlight ${h} in ${deck.id}/${slide.id}`).toBe(true);
          }
        }
        const femTargets = resolveProcessSlideTargets(slide, "female");
        expect(femaleIds.has(femTargets.focusOrganId), `Missing female organ ${femTargets.focusOrganId} in ${deck.id}/${slide.id}`).toBe(true);
      }
    }
  });

  it("updates store highlights, visible systems, and focus organ as user steps through Respiratory slides", () => {
    useAnatomyStore.getState().resetScene();
    useAnatomyStore.getState().startProcess("respiratory");
    expect(useAnatomyStore.getState().activeProcessId).toBe("respiratory");
    expect(useAnatomyStore.getState().activeProcessStep).toBe(0);
    expect(useAnatomyStore.getState().processHighlightIds.length).toBeGreaterThan(0);

    useAnatomyStore.getState().setProcessStep(2); // Trachea
    expect(useAnatomyStore.getState().activeProcessStep).toBe(2);
    expect(useAnatomyStore.getState().processHighlightIds).toContain("trachea");
    expect(useAnatomyStore.getState().visibleSystems.respiratory).toBe(true);

    useAnatomyStore.getState().startProcess(null);
    expect(useAnatomyStore.getState().activeProcessId).toBeNull();
    expect(useAnatomyStore.getState().processHighlightIds).toEqual([]);
  });

  it("restores original sex and selected organ cleanly when exiting Female Repro process slideshow", () => {
    useAnatomyStore.getState().resetScene();
    useAnatomyStore.getState().setSex("male");
    useAnatomyStore.getState().startProcess("female-reproductive");
    expect(useAnatomyStore.getState().sex).toBe("female");

    useAnatomyStore.getState().startProcess(null);
    expect(useAnatomyStore.getState().sex).toBe("male");
    expect(useAnatomyStore.getState().selectedOrganId).toBeNull();
    expect(useAnatomyStore.getState().focusRequestOrganId).toBeNull();
    expect(useAnatomyStore.getState().activeProcessId).toBeNull();
  });

  it("uses real 3D mesh IDs for Respiratory stage 1 (nasal cavity) and stage 2 (pharynx/larynx)", () => {
    const resp = SYSTEM_PROCESSES[0];
    expect(resp.slides[0].organId).toBe("nasal_septal_cartilage");
    expect(resp.slides[0].highlightOrganIds).toContain("inferior_nasal_concha_bone_r");
    expect(resp.slides[1].highlightOrganIds).toContain("pharynx_j");
    expect(resp.slides[1].highlightOrganIds).toContain("thyroid_cartilage");
  });
});
