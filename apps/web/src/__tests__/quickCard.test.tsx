import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ResolvedOrganInfo } from "../data/types";
import { getTextbookBrief } from "../data/textbookFacts";
import { QuickStructureCard } from "../components/QuickStructureCard";

const femurInfo: ResolvedOrganInfo = {
  organId: "femur_r",
  displayName: "Femur (right)",
  latinName: "Os femoris",
  system: "skeletal",
  laterality: "right",
  path: ["Bones of lower limb", "Bones of free lower limb"],
  classification: "Long bone",
  location: "Thigh",
  description: "Longest bone in the human body.",
  functionText: "Supports body weight and enables locomotion.",
  clinicalNotes: "Femoral neck fractures risk avascular necrosis.",
  relations: [],
  fmaId: "FMA:9611",
  uberonId: "UBERON:0000981",
  sourceCredit: "Z-Anatomy",
  license: "CC-BY-SA-4.0",
  reviewStatus: "seed_reference",
  curatedSlug: "femur",
};

const uncuratedInfo: ResolvedOrganInfo = {
  organId: "anterior_cells_of_ethmoid_bone_l",
  displayName: "Anterior cells of ethmoid bone (left)",
  latinName: "Cellulae ethmoidales anteriores",
  system: "skeletal",
  laterality: "left",
  path: ["Cranium", "Ethmoid bone"],
  classification: "Ethmoid bone",
  location: "Cranium › Ethmoid bone",
  description: "Paranasal air cells.",
  functionText: "Lightens skull and warms inspired air.",
  clinicalNotes: "Drains into middle nasal meatus.",
  relations: [],
  fmaId: null,
  uberonId: null,
  sourceCredit: "Z-Anatomy",
  license: "CC-BY-SA-4.0",
  reviewStatus: "atlas_taxonomy",
};

describe("Textbook Knowledge Base & Floating Quick-Info Card", () => {
  it("provides concise textbook-style facts for both curated and arbitrary structures", () => {
    const femurBrief = getTextbookBrief(femurInfo);
    expect(femurBrief.summary.length).toBeLessThanOrEqual(160);
    expect(femurBrief.keyBullets.length).toBeGreaterThanOrEqual(3);
    expect(femurBrief.referenceSource).toMatch(/Gray|Moore|Netter|TA2/i);

    const genericBrief = getTextbookBrief(uncuratedInfo);
    expect(genericBrief.summary.length).toBeLessThanOrEqual(160);
    expect(genericBrief.keyBullets.length).toBeGreaterThanOrEqual(3);
    expect(genericBrief.referenceSource.length).toBeGreaterThan(3);
  });

  it("renders floating quick card with crisp takeaways and invokes Deep Dive callback", () => {
    const onDeepDive = vi.fn();
    render(
      <QuickStructureCard
        info={femurInfo}
        onOpenDeepDive={onDeepDive}
        onHide={vi.fn()}
        onIsolate={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("Femur (right)")).toBeTruthy();
    expect(screen.getByText(/Os femoris/i)).toBeTruthy();
    expect(screen.getByText("~48 cm (18.9 in)")).toBeTruthy();
    const deepDiveBtn = screen.getByRole("button", { name: /deep dive/i });
    fireEvent.click(deepDiveBtn);
    expect(onDeepDive).toHaveBeenCalledTimes(1);
  });

  it("omits size row on QuickStructureCard for small irrelevant structures", () => {
    render(
      <QuickStructureCard
        info={uncuratedInfo}
        sex="male"
        onOpenDeepDive={vi.fn()}
        onHide={vi.fn()}
        onIsolate={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByText(/cm \(/i)).toBeNull();
  });
});
