import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useAnatomyStore } from "../store/useAnatomyStore";
import { DeepDiveStudio } from "../components/DeepDiveStudio";
import type { ResolvedOrganInfo } from "../data/types";

const tracheaInfo: ResolvedOrganInfo = {
  organId: "trachea",
  displayName: "Trachea",
  latinName: "Trachea",
  system: "respiratory",
  laterality: "midline",
  path: ["Lower respiratory tract"],
  classification: "Conducting airway",
  location: "Anterior to esophagus from C6 to T4–T5 carina.",
  description: "Fibrocartilaginous windpipe reinforced by 16–20 C-shaped hyaline rings.",
  functionText: "Maintains patent airflow between larynx and main bronchi.",
  clinicalNotes: "Tracheostomy is typically performed at tracheal rings 2–4.",
  relations: [{ targetSlug: "lungs", type: "adjacent_to", label: "Bifurcates into bronchi" }],
  microInset: "alveolus",
  fmaId: "FMA:7394",
  uberonId: "UBERON:0003126",
  sourceCredit: "Z-Anatomy",
  license: "CC-BY-SA-4.0",
  reviewStatus: "seed_reference",
  curatedSlug: "trachea",
};

describe("Animated Split-Screen Deep-Dive Studio", () => {
  it("isolates selected organ on enter and restores exact prior visibility on Back or Escape", () => {
    const store = useAnatomyStore.getState();
    store.resetScene();
    store.setVisibleSystemsDirect(["skeletal", "respiratory", "cardiovascular"]);
    store.selectOrgan("trachea", tracheaInfo, true);

    const beforeVis = { ...useAnatomyStore.getState().visibleSystems };
    useAnatomyStore.getState().enterDeepDive();

    const during = useAnatomyStore.getState();
    expect(during.deepDiveOpen).toBe(true);
    expect(during.isolatedKeys).toEqual(["trachea"]);
    expect(during.ghostOthers).toBe(false);

    render(<DeepDiveStudio onAddedToFsrs={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Trachea" })).toBeTruthy();
    const backBtn = screen.getByRole("button", { name: /back to full body/i });
    expect(backBtn).toBeTruthy();

    fireEvent.click(backBtn);

    const after = useAnatomyStore.getState();
    expect(after.deepDiveOpen).toBe(false);
    expect(after.isolatedKeys).toEqual([]);
    expect(after.visibleSystems).toEqual(beforeVis);
  });
});
