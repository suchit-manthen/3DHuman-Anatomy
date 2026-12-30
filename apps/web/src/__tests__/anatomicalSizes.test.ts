import { describe, expect, it } from "vitest";
import { formatCmAndIn, getAnatomicalSize } from "../data/anatomicalSizes";

describe("Sex-Specific Anatomical Average Length / Size", () => {
  it("formats centimeters with inches in brackets cleanly", () => {
    expect(formatCmAndIn(48)).toBe("~48 cm (18.9 in)");
    expect(formatCmAndIn(43.5)).toBe("~43.5 cm (17.1 in)");
    expect(formatCmAndIn(25)).toBe("~25 cm (9.8 in)");
  });

  it("shows distinct Male vs Female average lengths for major applicable bones and organs", () => {
    const femurMale = getAnatomicalSize(
      { organId: "femur_r", displayName: "Femur (right)", system: "skeletal" },
      "male"
    );
    const femurFemale = getAnatomicalSize(
      { organId: "femur_r", displayName: "Femur (right)", system: "skeletal" },
      "female"
    );
    expect(femurMale?.formatted).toBe("~48 cm (18.9 in)");
    expect(femurFemale?.formatted).toBe("~43.5 cm (17.1 in)");
    expect(femurMale?.cm).toBeGreaterThan(femurFemale!.cm);

    const tracheaMale = getAnatomicalSize(
      { organId: "trachea", displayName: "Trachea", system: "respiratory" },
      "male"
    );
    const tracheaFemale = getAnatomicalSize(
      { organId: "trachea", displayName: "Trachea", system: "respiratory" },
      "female"
    );
    expect(tracheaMale?.formatted).toBe("~11.5 cm (4.5 in)");
    expect(tracheaFemale?.formatted).toBe("~10.5 cm (4.1 in)");

    const uterusFemale = getAnatomicalSize(
      { organId: "body_of_uterus", displayName: "Body of uterus", system: "reproductive" },
      "female"
    );
    expect(uterusFemale?.formatted).toMatch(/cm \(.*in\)/);
  });

  it("does NOT show sizes for small/irrelevant bones, ligaments, bursae, or sub-structures", () => {
    expect(
      getAnatomicalSize(
        { organId: "anterior_cells_of_ethmoid_bone_l", displayName: "Anterior cells of ethmoid bone (left)", system: "skeletal" },
        "male"
      )
    ).toBeNull();
    expect(
      getAnatomicalSize(
        { organId: "ligament_of_head_of_femur_r", displayName: "Ligament of head of femur (right)", system: "articular" },
        "male"
      )
    ).toBeNull();
    expect(
      getAnatomicalSize(
        { organId: "subtendinous_prepatellar_bursa_l", displayName: "Subtendinous prepatellar bursa (left)", system: "muscular" },
        "male"
      )
    ).toBeNull();
    expect(
      getAnatomicalSize(
        { organId: "pisiform_l", displayName: "Pisiform (left)", system: "skeletal" },
        "female"
      )
    ).toBeNull();
  });

  it("returns null for sex-specific organs when queried under the opposite sex", () => {
    expect(
      getAnatomicalSize({ organId: "prostate", displayName: "Prostate", system: "reproductive" }, "female")
    ).toBeNull();
    expect(
      getAnatomicalSize({ organId: "body_of_uterus", displayName: "Body of uterus", system: "reproductive" }, "male")
    ).toBeNull();
  });
});
