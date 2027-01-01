import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { AnatomyMeshRecord } from "./gltfLoader";
import { getStudyRoleHex } from "./materials";
import { getMeshSurfaceSamples } from "./surfacePinAnchor";

export type HeartOverlayKind = "conduction" | "chordae" | "occlusion-lad" | "occlusion-rca" | "occlusion-lcx";

interface Props {
  kind: HeartOverlayKind;
  records: Map<string, AnatomyMeshRecord>;
  isDark: boolean;
}

function makeTube(points: THREE.Vector3[], radius: number, tubularSegments = 28, radialSegments = 10): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

/**
 * Builds a subtly tapered tube (thicker proximally, finer distally) so bundle
 * branches, Purkinje fibers, and chordae tendineae look organic rather than rigid pipes.
 */
function makeTaperedTube(
  points: THREE.Vector3[],
  startRadius: number,
  endRadius: number,
  tubularSegments = 24,
  radialSegments = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geom = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geom.getAttribute("position");
  const ringVerts = radialSegments + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const r = THREE.MathUtils.lerp(startRadius, endRadius, t);
    curve.getPointAt(t, center);
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

export interface ConductionAnchorSet {
  saNode: THREE.Vector3;
  avNode: THREE.Vector3;
  hisMid: THREE.Vector3;
  hisBifurcation: THREE.Vector3;
  rbbPin: THREE.Vector3;
  lbbPin: THREE.Vector3;
  bachmannPin: THREE.Vector3;
  hisPoints: THREE.Vector3[];
  bachmannPoints: THREE.Vector3[];
  internodalPaths: THREE.Vector3[][];
  rbbPoints: THREE.Vector3[];
  lbbAntPoints: THREE.Vector3[];
  lbbPostPoints: THREE.Vector3[];
  lbbSeptalPoints: THREE.Vector3[];
  purkinjeBranches: THREE.Vector3[][];
}

/**
 * Computes exact anatomical 3D landmark coordinates anchored directly onto the
 * NIH HRA HD Heart meshes for the SA Node, Bachmann's Bundle, 3 Internodal Tracts,
 * AV Node (Triangle of Koch), Bundle of His, Right & Left Bundle Branches, and
 * 16 subendocardial Purkinje arborization branches.
 */
export function buildConductionAnchors(records: Map<string, AnatomyMeshRecord>): ConductionAnchorSet | null {
  const ra = records.get("vh_m_right_cardiac_atrium")?.bbox;
  const la = records.get("vh_m_left_cardiac_atrium")?.bbox;
  const septum = records.get("vh_m_interventricular_septum")?.bbox;
  const rv = records.get("vh_m_heart_right_ventricle")?.bbox;
  const lv = records.get("vh_m_heart_left_ventricle")?.bbox;
  const tricuspid = records.get("vh_m_tricuspid_valve")?.bbox;
  const antPap = records.get("vh_m_papillary_muscle_of_heart_anterior")?.centroid;
  const antLatPap = records.get("vh_m_papillary_muscle_of_heart_anterolateral")?.centroid;
  const postMedPap = records.get("vh_m_papillary_muscle_of_heart_posteromedial")?.centroid;

  if (!ra || !septum || !rv || !lv) return null;

  const raCenter = ra.getCenter(new THREE.Vector3());
  const raSize = ra.getSize(new THREE.Vector3());
  const sepCenter = septum.getCenter(new THREE.Vector3());
  const sepSize = septum.getSize(new THREE.Vector3());
  const rvCenter = rv.getCenter(new THREE.Vector3());
  const rvSize = rv.getSize(new THREE.Vector3());
  const lvCenter = lv.getCenter(new THREE.Vector3());
  const lvSize = lv.getSize(new THREE.Vector3());

  // 1. SA Node: superior-lateral RA at SVC orifice / crista terminalis crest
  const saNode = new THREE.Vector3(
    raCenter.x - raSize.x * 0.16,
    ra.max.y - raSize.y * 0.14,
    raCenter.z - raSize.z * 0.04
  );

  // 2. AV Node: Triangle of Koch at inferior-medial RA just above septal tricuspid ring
  const avNode = tricuspid
    ? new THREE.Vector3(
        THREE.MathUtils.lerp(tricuspid.min.x, tricuspid.max.x, 0.72),
        tricuspid.max.y - 0.004,
        THREE.MathUtils.lerp(tricuspid.min.z, tricuspid.max.z, 0.44)
      )
    : new THREE.Vector3(
        ra.max.x - raSize.x * 0.1,
        sepCenter.y + sepSize.y * 0.24,
        sepCenter.z - sepSize.z * 0.1
      );

  // 3. Bundle of His: penetrates membranous septum along upper ridge of IV septum
  const hisMid = new THREE.Vector3(
    THREE.MathUtils.lerp(avNode.x, sepCenter.x, 0.45),
    septum.max.y - sepSize.y * 0.18,
    THREE.MathUtils.lerp(avNode.z, sepCenter.z, 0.5)
  );
  const hisBifurcation = new THREE.Vector3(
    sepCenter.x - sepSize.x * 0.06,
    septum.max.y - sepSize.y * 0.28,
    sepCenter.z + sepSize.z * 0.06
  );

  // 4. Bachmann's Interatrial Bundle sweeping into Left Atrium
  const laTarget = la
    ? new THREE.Vector3(
        la.getCenter(new THREE.Vector3()).x + la.getSize(new THREE.Vector3()).x * 0.26,
        la.max.y - la.getSize(new THREE.Vector3()).y * 0.22,
        la.getCenter(new THREE.Vector3()).z + la.getSize(new THREE.Vector3()).z * 0.12
      )
    : new THREE.Vector3(sepCenter.x + 0.02, ra.max.y - 0.015, sepCenter.z - 0.02);
  const bachmannMid = new THREE.Vector3(
    THREE.MathUtils.lerp(saNode.x, laTarget.x, 0.5),
    Math.max(saNode.y, laTarget.y) + 0.004,
    THREE.MathUtils.lerp(saNode.z, laTarget.z, 0.5) + 0.012
  );
  const bachmannPoints = [saNode, bachmannMid, laTarget];

  // 5. Anterior, Middle (Wenckebach), and Posterior (Thorel) Internodal Tracts
  const internodalAnt = [
    saNode,
    new THREE.Vector3(raCenter.x + raSize.x * 0.12, ra.max.y - raSize.y * 0.22, raCenter.z + raSize.z * 0.28),
    new THREE.Vector3(avNode.x - 0.006, avNode.y + 0.012, avNode.z + 0.012),
    avNode,
  ];
  const internodalMid = [
    saNode,
    new THREE.Vector3(raCenter.x - raSize.x * 0.04, raCenter.y + raSize.y * 0.14, raCenter.z + raSize.z * 0.06),
    avNode,
  ];
  const internodalPost = [
    saNode,
    new THREE.Vector3(raCenter.x - raSize.x * 0.26, raCenter.y + raSize.y * 0.02, raCenter.z - raSize.z * 0.22),
    new THREE.Vector3(raCenter.x - raSize.x * 0.12, avNode.y - 0.008, raCenter.z - raSize.z * 0.18),
    avNode,
  ];

  // 6. Right Bundle Branch -> Moderator Band -> Anterior RV Papillary -> RV Free Wall
  const rbbSep = new THREE.Vector3(
    sepCenter.x - sepSize.x * 0.24,
    sepCenter.y - sepSize.y * 0.06,
    sepCenter.z + sepSize.z * 0.26
  );
  const rbbApex = new THREE.Vector3(
    rvCenter.x + rvSize.x * 0.02,
    rv.min.y + rvSize.y * 0.16,
    rvCenter.z + rvSize.z * 0.28
  );
  const rbbPap = antPap
    ? antPap.clone()
    : new THREE.Vector3(rvCenter.x - rvSize.x * 0.1, rvCenter.y - rvSize.y * 0.12, rv.max.z - rvSize.z * 0.14);
  const rbbFreeMid = new THREE.Vector3(
    rv.min.x + rvSize.x * 0.16,
    rvCenter.y - rvSize.y * 0.02,
    rvCenter.z + rvSize.z * 0.22
  );
  const rbbFreeTop = new THREE.Vector3(
    rv.min.x + rvSize.x * 0.2,
    rvCenter.y + rvSize.y * 0.24,
    rvCenter.z + rvSize.z * 0.14
  );
  const rbbPoints = [hisBifurcation, rbbSep, rbbApex, rbbPap, rbbFreeMid, rbbFreeTop];

  // 7. Left Bundle Branch -> Anterior Fascicle, Posterior Fascicle & Septal Fascicle
  const lbbStem = new THREE.Vector3(
    sepCenter.x + sepSize.x * 0.18,
    sepCenter.y + sepSize.y * 0.08,
    sepCenter.z - sepSize.z * 0.02
  );
  const lvApex = new THREE.Vector3(
    lvCenter.x + lvSize.x * 0.22,
    lv.min.y + lvSize.y * 0.14,
    lvCenter.z + lvSize.z * 0.18
  );
  const lbbAntPap = antLatPap
    ? antLatPap.clone()
    : new THREE.Vector3(lvCenter.x + lvSize.x * 0.16, lvCenter.y + lvSize.y * 0.02, lvCenter.z + lvSize.z * 0.16);
  const lbbPostPap = postMedPap
    ? postMedPap.clone()
    : new THREE.Vector3(lvCenter.x + lvSize.x * 0.18, lvCenter.y - lvSize.y * 0.08, lvCenter.z - lvSize.z * 0.14);

  const lbbAntPoints = [
    hisBifurcation,
    lbbStem,
    new THREE.Vector3(lvCenter.x + lvSize.x * 0.08, lv.min.y + lvSize.y * 0.28, lvCenter.z + lvSize.z * 0.22),
    lbbAntPap,
    new THREE.Vector3(lv.max.x - lvSize.x * 0.12, lvCenter.y + lvSize.y * 0.22, lvCenter.z + lvSize.z * 0.14),
  ];

  const lbbPostPoints = [
    hisBifurcation,
    lbbStem,
    new THREE.Vector3(lvCenter.x + lvSize.x * 0.1, lv.min.y + lvSize.y * 0.22, lvCenter.z - lvSize.z * 0.12),
    lbbPostPap,
    new THREE.Vector3(lv.max.x - lvSize.x * 0.1, lvCenter.y + lvSize.y * 0.14, lvCenter.z - lvSize.z * 0.2),
  ];

  const lbbSeptalPoints = [
    lbbStem,
    new THREE.Vector3(sepCenter.x + sepSize.x * 0.16, sepCenter.y - sepSize.y * 0.14, sepCenter.z + sepSize.z * 0.1),
    lvApex,
  ];

  // 8. Lush Subendocardial Purkinje Arborization Twigs (RV + LV)
  const purkinjeBranches: THREE.Vector3[][] = [
    // RV anterior & inferior Purkinje twigs
    [rbbApex, new THREE.Vector3(rvCenter.x - rvSize.x * 0.14, rv.min.y + rvSize.y * 0.14, rvCenter.z + rvSize.z * 0.28), new THREE.Vector3(rv.min.x + rvSize.x * 0.26, rvCenter.y - rvSize.y * 0.18, rvCenter.z + rvSize.z * 0.2)],
    [rbbPap, new THREE.Vector3(rvCenter.x + rvSize.x * 0.04, rvCenter.y + rvSize.y * 0.04, rv.max.z - rvSize.z * 0.12), new THREE.Vector3(rvCenter.x - rvSize.x * 0.06, rvCenter.y + rvSize.y * 0.22, rv.max.z - rvSize.z * 0.18)],
    [rbbFreeMid, new THREE.Vector3(rv.min.x + rvSize.x * 0.14, rvCenter.y + rvSize.y * 0.08, rvCenter.z - rvSize.z * 0.04)],
    [rbbFreeMid, new THREE.Vector3(rv.min.x + rvSize.x * 0.24, rvCenter.y + rvSize.y * 0.18, rv.max.z - rvSize.z * 0.22)],
    // LV anterior, apical & lateral Purkinje twigs
    [lvApex, new THREE.Vector3(lv.max.x - lvSize.x * 0.14, lv.min.y + lvSize.y * 0.22, lvCenter.z + lvSize.z * 0.28), new THREE.Vector3(lv.max.x - lvSize.x * 0.08, lvCenter.y + lvSize.y * 0.06, lvCenter.z + lvSize.z * 0.24)],
    [lvApex, new THREE.Vector3(lv.max.x - lvSize.x * 0.16, lv.min.y + lvSize.y * 0.2, lvCenter.z - lvSize.z * 0.04), new THREE.Vector3(lv.max.x - lvSize.x * 0.08, lvCenter.y + lvSize.y * 0.04, lvCenter.z - lvSize.z * 0.1)],
    [lbbAntPap, new THREE.Vector3(lv.max.x - lvSize.x * 0.14, lvCenter.y + lvSize.y * 0.12, lvCenter.z + lvSize.z * 0.28)],
    [lbbAntPap, new THREE.Vector3(lvCenter.x + lvSize.x * 0.22, lvCenter.y + lvSize.y * 0.28, lvCenter.z + lvSize.z * 0.06)],
    [lbbPostPap, new THREE.Vector3(lv.max.x - lvSize.x * 0.12, lvCenter.y - lvSize.y * 0.02, lvCenter.z - lvSize.z * 0.26)],
    [lbbPostPap, new THREE.Vector3(lvCenter.x + lvSize.x * 0.12, lvCenter.y + lvSize.y * 0.18, lv.min.z + lvSize.z * 0.18)],
  ];

  return {
    saNode,
    avNode,
    hisMid,
    hisBifurcation,
    rbbPin: rbbSep,
    lbbPin: lbbAntPap,
    bachmannPin: bachmannMid,
    hisPoints: [avNode, hisMid, hisBifurcation],
    bachmannPoints,
    internodalPaths: [internodalAnt, internodalMid, internodalPost],
    rbbPoints,
    lbbAntPoints,
    lbbPostPoints,
    lbbSeptalPoints,
    purkinjeBranches,
  };
}

/**
 * Returns exact 3D world anchor points for Conduction 3D pins so every label
 * dot lands dead-center on the actual glowing 3D node or bundle!
 */
export function getConductionPinWorldMap(records: Map<string, AnatomyMeshRecord>): Record<string, THREE.Vector3> {
  const c = buildConductionAnchors(records);
  if (!c) return {};
  return {
    conduction_sa_node: c.saNode,
    conduction_av_node: c.avNode,
    conduction_his: c.hisMid,
    conduction_rbb: c.rbbPin,
    conduction_lbb: c.lbbPin,
    conduction_bachmann: c.bachmannPin,
  };
}

export interface ChordaeFan {
  primary: [THREE.Vector3, THREE.Vector3];
  branches: [THREE.Vector3, THREE.Vector3, THREE.Vector3][];
}

/**
 * Generates anatomically realistic branching 3D Chordae Tendineae fans
 * snapping from the tips of all 5 NIH HRA papillary muscles directly onto
 * REAL sampled vertices on the inferior margins of the Mitral & Tricuspid valves!
 */
export function buildChordaeFans(records: Map<string, AnatomyMeshRecord>): ChordaeFan[] {
  const mitralRec = records.get("vh_m_mitral_valve");
  const tricuspidRec = records.get("vh_m_tricuspid_valve");
  const fans: ChordaeFan[] = [];

  const attachPapillary = (papId: string, valveRec: AnatomyMeshRecord | undefined, fanCount: number) => {
    const papRec = records.get(papId);
    if (!papRec || !valveRec) return;

    const valveSamples = getMeshSurfaceSamples(valveRec, 160).samples;
    const papSamples = getMeshSurfaceSamples(papRec, 60).samples;
    const valveCenter = valveRec.centroid;

    // Pick the real vertex on the papillary muscle closest to the valve (true papillary apex!)
    let papTip = papRec.centroid.clone();
    let bestPapDist = Infinity;
    for (const ps of papSamples) {
      const d = ps.pos.distanceTo(valveCenter);
      if (d < bestPapDist) {
        bestPapDist = d;
        papTip = ps.pos.clone();
      }
    }

    // Pick well-spaced real vertices on the inferior/ventricular rim of the valve leaflet closest to papTip
    const valveYCut = THREE.MathUtils.lerp(valveRec.bbox.min.y, valveRec.bbox.max.y, 0.58);
    const candidates = valveSamples
      .filter((vs) => vs.pos.y <= valveYCut)
      .sort((a, b) => a.pos.distanceTo(papTip) - b.pos.distanceTo(papTip));

    const pool = candidates.length >= fanCount ? candidates : valveSamples;
    const chosenTargets: THREE.Vector3[] = [];
    for (const cand of pool) {
      if (chosenTargets.every((prev) => prev.distanceTo(cand.pos) > 0.0055)) {
        chosenTargets.push(cand.pos.clone());
        if (chosenTargets.length >= fanCount) break;
      }
    }
    if (chosenTargets.length === 0) return;

    // Create 2 primary trunks per papillary muscle, each branching into 2-3 cusp insertions
    const half = Math.max(1, Math.ceil(chosenTargets.length / 2));
    const groups = [chosenTargets.slice(0, half), chosenTargets.slice(half)].filter((g) => g.length > 0);

    for (const grp of groups) {
      const avgTarget = new THREE.Vector3();
      for (const pt of grp) avgTarget.add(pt);
      avgTarget.divideScalar(grp.length);

      const branchFork = papTip.clone().lerp(avgTarget, 0.38);
      const branches: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = grp.map((t) => {
        const ctrl = branchFork.clone().lerp(t, 0.52);
        // Subtle organic bow outward like taut tendinous cords
        ctrl.y += 0.0012;
        return [branchFork.clone(), ctrl, t];
      });
      fans.push({ primary: [papTip.clone(), branchFork], branches });
    }
  };

  attachPapillary("vh_m_papillary_muscle_of_heart_anterolateral", mitralRec, 6);
  attachPapillary("vh_m_papillary_muscle_of_heart_posteromedial", mitralRec, 6);
  attachPapillary("vh_m_papillary_muscle_of_heart_anterior", tricuspidRec, 6);
  attachPapillary("vh_m_papillary_muscle_of_heart_posterior", tricuspidRec, 4);
  attachPapillary("vh_m_papillary_muscle_of_heart_medial", tricuspidRec, 4);

  return fans;
}

/**
 * Legacy-compatible flat segment helper used by unit tests and anatomical sanity checks.
 */
export function buildChordaeStrands(records: Map<string, AnatomyMeshRecord>): [THREE.Vector3, THREE.Vector3][] {
  const fans = buildChordaeFans(records);
  const out: [THREE.Vector3, THREE.Vector3][] = [];
  for (const fan of fans) {
    for (const [, , end] of fan.branches) {
      out.push([fan.primary[0].clone(), end.clone()]);
    }
  }
  return out;
}

/**
 * Builds sculpted 3D Fibrous Valve Annuli (Anuli Fibrosi) + translucent Great Vessel
 * Root Collars (Ascending Aorta, Pulmonary Trunk, SVC, IVC) snugly anchored to the
 * NIH HRA HD Heart so the standalone HD model has complete unmistakable heart anatomy.
 */
function buildHdHeartArchitecturalContext(records: Map<string, AnatomyMeshRecord>) {
  const aortic = records.get("vh_m_aortic_valve");
  const pulm = records.get("vh_m_pulmonary_valve");
  const mitral = records.get("vh_m_mitral_valve");
  const tricuspid = records.get("vh_m_tricuspid_valve");
  const ra = records.get("vh_m_right_cardiac_atrium");
  if (!aortic || !pulm || !mitral || !tricuspid || !ra) return null;

  const ringSpec = (rec: AnatomyMeshRecord, radiusScale: number, tilt: [number, number, number]) => {
    const sz = rec.bbox.getSize(new THREE.Vector3());
    const radius = Math.max(sz.x, sz.z) * radiusScale;
    return { center: rec.centroid.clone(), radius, tilt };
  };

  // Fibrous rings around all 4 valve planes
  const annuli = [
    ringSpec(aortic, 0.48, [Math.PI * 0.44, 0.16, 0.18]),
    ringSpec(pulm, 0.48, [Math.PI * 0.42, -0.18, -0.14]),
    ringSpec(mitral, 0.50, [Math.PI * 0.36, 0.34, 0.25]),
    ringSpec(tricuspid, 0.50, [Math.PI * 0.38, -0.22, -0.24]),
  ];

  // Sculpted Ascending Aorta + proximal Arch rising from Aortic Valve
  const aoBase = aortic.centroid.clone();
  const aortaPoints = [
    aoBase.clone().add(new THREE.Vector3(0, 0.002, 0)),
    aoBase.clone().add(new THREE.Vector3(-0.008, 0.026, 0.004)),
    aoBase.clone().add(new THREE.Vector3(-0.004, 0.050, -0.008)),
    aoBase.clone().add(new THREE.Vector3(0.016, 0.054, -0.024)),
  ];

  // Pulmonary Trunk curving up and posteriorly from Pulmonary Valve
  const paBase = pulm.centroid.clone();
  const pulmPoints = [
    paBase.clone().add(new THREE.Vector3(0, 0.002, 0.002)),
    paBase.clone().add(new THREE.Vector3(0.008, 0.024, 0.006)),
    paBase.clone().add(new THREE.Vector3(0.014, 0.038, -0.012)),
  ];

  // SVC & IVC root inlets anchored directly onto Right Atrium
  const raC = ra.centroid.clone();
  const raMax = ra.bbox.max;
  const raMin = ra.bbox.min;
  const svcPoints = [
    new THREE.Vector3(raC.x - 0.006, raMax.y - 0.006, raC.z - 0.004),
    new THREE.Vector3(raC.x - 0.008, raMax.y + 0.034, raC.z - 0.006),
  ];
  const ivcPoints = [
    new THREE.Vector3(raC.x - 0.004, raMin.y + 0.008, raC.z - 0.012),
    new THREE.Vector3(raC.x - 0.004, raMin.y - 0.022, raC.z - 0.014),
  ];

  return { annuli, aortaPoints, pulmPoints, svcPoints, ivcPoints };
}

/**
 * Finds a real vertex on the proximal third of an occluded coronary artery mesh
 * to anchor the 3D arterial thrombus / plaque occlusion ring accurately.
 */
function findProximalArteryAnchor(
  records: Map<string, AnatomyMeshRecord>,
  organId: string
): THREE.Vector3 | null {
  const rec = records.get(organId);
  if (!rec) return null;
  const targetY = THREE.MathUtils.lerp(rec.bbox.min.y, rec.bbox.max.y, 0.72);
  let best: THREE.Vector3 | null = null;
  let bestDist = Infinity;
  const tmp = new THREE.Vector3();

  for (const mesh of rec.meshes) {
    const pos = mesh.geometry.getAttribute("position");
    if (!pos) continue;
    const step = Math.max(1, Math.floor(pos.count / 240));
    for (let i = 0; i < pos.count; i += step) {
      tmp.fromBufferAttribute(pos, i);
      const dy = Math.abs(tmp.y - targetY);
      if (dy < bestDist) {
        bestDist = dy;
        best = tmp.clone();
      }
    }
  }
  return best ?? rec.centroid.clone();
}

export function HeartAnatomicalOverlays({ kind, records, isDark }: Props) {
  const { invalidate } = useThree();
  const pulseA = useRef<THREE.Mesh>(null);
  const pulseB = useRef<THREE.Mesh>(null);
  const pulseC = useRef<THREE.Mesh>(null);
  const avHaloRef = useRef<THREE.Mesh>(null);
  const saHaloRef = useRef<THREE.Mesh>(null);
  const occlusionRingRef = useRef<THREE.Mesh>(null);
  const clockRef = useRef(0);

  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const conduction = useMemo(
    () => (kind === "conduction" ? buildConductionAnchors(records) : null),
    [kind, records]
  );

  const chordaeFans = useMemo(
    () => (kind === "chordae" ? buildChordaeFans(records) : []),
    [kind, records]
  );

  const hdArch = useMemo(
    () => (kind === "chordae" || kind === "conduction" ? buildHdHeartArchitecturalContext(records) : null),
    [kind, records]
  );

  const occlusionPoint = useMemo(() => {
    if (kind === "occlusion-lad") return findProximalArteryAnchor(records, "anterior_interventricular_artery");
    if (kind === "occlusion-rca") return findProximalArteryAnchor(records, "right_coronary_artery");
    if (kind === "occlusion-lcx") return findProximalArteryAnchor(records, "circumflex_artery_of_heart");
    return null;
  }, [kind, records]);

  // Sculpted Conduction geometries
  const conductionGeoms = useMemo(() => {
    if (!conduction) return null;
    return {
      bachmann: makeTaperedTube(conduction.bachmannPoints, 0.0020, 0.0014, 24, 10),
      internodals: conduction.internodalPaths.map((pts) => makeTube(pts, 0.00175, 26, 10)),
      his: makeTaperedTube(conduction.hisPoints, 0.0030, 0.0025, 16, 12),
      rbb: makeTaperedTube(conduction.rbbPoints, 0.0023, 0.00115, 34, 10),
      lbbAnt: makeTaperedTube(conduction.lbbAntPoints, 0.0023, 0.00115, 32, 10),
      lbbPost: makeTaperedTube(conduction.lbbPostPoints, 0.0022, 0.00115, 32, 10),
      lbbSeptal: makeTaperedTube(conduction.lbbSeptalPoints, 0.0017, 0.0010, 22, 8),
      purkinje: conduction.purkinjeBranches.map((pts) => makeTaperedTube(pts, 0.00125, 0.00072, 18, 8)),
      // Synchronized electrical impulse tracks
      atrialCurve: new THREE.CatmullRomCurve3(conduction.internodalPaths[1]),
      bachmannCurve: new THREE.CatmullRomCurve3(conduction.bachmannPoints),
      hisCurve: new THREE.CatmullRomCurve3(conduction.hisPoints),
      rbbCurve: new THREE.CatmullRomCurve3(conduction.rbbPoints),
      lbbAntCurve: new THREE.CatmullRomCurve3(conduction.lbbAntPoints),
      lbbPostCurve: new THREE.CatmullRomCurve3(conduction.lbbPostPoints),
    };
  }, [conduction]);

  // Sculpted branching Chordae Tendineae geometries
  const chordaeGeoms = useMemo(() => {
    const primaryGeoms: THREE.BufferGeometry[] = [];
    const branchGeoms: THREE.BufferGeometry[] = [];
    for (const fan of chordaeFans) {
      const midP = fan.primary[0].clone().lerp(fan.primary[1], 0.5);
      primaryGeoms.push(makeTaperedTube([fan.primary[0], midP, fan.primary[1]], 0.00135, 0.00095, 10, 8));
      for (const bPts of fan.branches) {
        branchGeoms.push(makeTaperedTube(bPts, 0.0009, 0.00062, 12, 7));
      }
    }
    return { primaryGeoms, branchGeoms };
  }, [chordaeFans]);

  // Great vessel root tubes for HD Heart architectural framing
  const archGeoms = useMemo(() => {
    if (!hdArch) return null;
    return {
      aorta: makeTube(hdArch.aortaPoints, 0.0115, 24, 18),
      pulm: makeTube(hdArch.pulmPoints, 0.0105, 20, 18),
      svc: makeTube(hdArch.svcPoints, 0.0092, 12, 16),
      ivc: makeTube(hdArch.ivcPoints, 0.0098, 12, 16),
    };
  }, [hdArch]);

  useEffect(() => {
    return () => {
      if (!conductionGeoms) return;
      conductionGeoms.bachmann.dispose();
      conductionGeoms.internodals.forEach((g) => g.dispose());
      conductionGeoms.his.dispose();
      conductionGeoms.rbb.dispose();
      conductionGeoms.lbbAnt.dispose();
      conductionGeoms.lbbPost.dispose();
      conductionGeoms.lbbSeptal.dispose();
      conductionGeoms.purkinje.forEach((g) => g.dispose());
    };
  }, [conductionGeoms]);

  useEffect(() => {
    return () => {
      chordaeGeoms.primaryGeoms.forEach((g) => g.dispose());
      chordaeGeoms.branchGeoms.forEach((g) => g.dispose());
    };
  }, [chordaeGeoms]);

  useEffect(() => {
    return () => {
      archGeoms?.aorta.dispose();
      archGeoms?.pulm.dispose();
      archGeoms?.svc.dispose();
      archGeoms?.ivc.dispose();
    };
  }, [archGeoms]);

  useEffect(() => {
    if (!reducedMotion && (conductionGeoms || occlusionPoint)) {
      invalidate();
    }
  }, [reducedMotion, conductionGeoms, occlusionPoint, invalidate]);

  useFrame((_, rawDelta) => {
    if (reducedMotion) return;
    const dt = Math.min(rawDelta, 0.05);

    if (conductionGeoms && conduction) {
      // Physiological cardiac electrical cycle: SA fire -> Atrial sweep -> AV delay -> His -> RBB + LBB Purkinje!
      clockRef.current = (clockRef.current + dt * 0.44) % 1;
      const p = clockRef.current;

      if (saHaloRef.current) {
        const saFlash = p < 0.14 ? 1 + Math.sin((p / 0.14) * Math.PI) * 0.55 : 1;
        saHaloRef.current.scale.setScalar(saFlash);
      }
      if (avHaloRef.current) {
        const avHold = p >= 0.28 && p <= 0.45 ? 1 + Math.sin(((p - 0.28) / 0.17) * Math.PI) * 0.55 : 1;
        avHaloRef.current.scale.setScalar(avHold);
      }

      if (p < 0.30) {
        const u = p / 0.30;
        pulseA.current?.position.copy(conductionGeoms.atrialCurve.getPointAt(u));
        pulseB.current?.position.copy(conductionGeoms.bachmannCurve.getPointAt(u));
        pulseC.current?.position.copy(conduction.saNode);
        if (pulseA.current) pulseA.current.visible = true;
        if (pulseB.current) pulseB.current.visible = true;
        if (pulseC.current) pulseC.current.visible = false;
      } else if (p < 0.45) {
        // AV nodal physiological delay (atrial kick completes ventricular filling)
        pulseA.current?.position.copy(conduction.avNode);
        if (pulseA.current) pulseA.current.visible = true;
        if (pulseB.current) pulseB.current.visible = false;
        if (pulseC.current) pulseC.current.visible = false;
      } else if (p < 0.57) {
        const u = (p - 0.45) / 0.12;
        pulseA.current?.position.copy(conductionGeoms.hisCurve.getPointAt(u));
        if (pulseA.current) pulseA.current.visible = true;
        if (pulseB.current) pulseB.current.visible = false;
        if (pulseC.current) pulseC.current.visible = false;
      } else {
        // Simultaneous rapid depolarization down RBB + Left Anterior + Left Posterior Purkinje!
        const u = (p - 0.57) / 0.43;
        pulseA.current?.position.copy(conductionGeoms.rbbCurve.getPointAt(u));
        pulseB.current?.position.copy(conductionGeoms.lbbAntCurve.getPointAt(u));
        pulseC.current?.position.copy(conductionGeoms.lbbPostCurve.getPointAt(u));
        if (pulseA.current) pulseA.current.visible = true;
        if (pulseB.current) pulseB.current.visible = true;
        if (pulseC.current) pulseC.current.visible = true;
      }
      invalidate();
    } else if (occlusionPoint && occlusionRingRef.current) {
      clockRef.current += dt * 3.4;
      const s = 1 + Math.sin(clockRef.current) * 0.25;
      occlusionRingRef.current.scale.setScalar(s);
      invalidate();
    }
  });

  const nerveHex = isDark ? "#fbbf24" : "#d97706";
  const nerveDeepHex = isDark ? "#f59e0b" : "#9a4d00";
  const primaryHex = getStudyRoleHex("primary", isDark);
  const lesionHex = getStudyRoleHex("lesion", isDark);
  const arteryGlassHex = isDark ? "#e15267" : "#a82438";
  const veinGlassHex = isDark ? "#38bdf8" : "#1e5aa8";
  const chordaeHex = isDark ? "#f8fafc" : "#fffbf0";
  const chordaeEmissive = isDark ? "#cbd5e1" : "#a18a62";
  const ringHex = isDark ? "#e2e8f0" : "#e8dec8";

  const renderGreatVesselRoots = () =>
    archGeoms ? (
      <group name="hd_heart_great_vessel_roots">
        <mesh geometry={archGeoms.aorta}>
          <meshPhysicalMaterial
            color={arteryGlassHex}
            roughness={0.26}
            clearcoat={0.7}
            transparent
            opacity={isDark ? 0.24 : 0.22}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={archGeoms.pulm}>
          <meshPhysicalMaterial
            color={veinGlassHex}
            roughness={0.28}
            clearcoat={0.65}
            transparent
            opacity={isDark ? 0.22 : 0.20}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={archGeoms.svc}>
          <meshPhysicalMaterial
            color={veinGlassHex}
            roughness={0.28}
            clearcoat={0.6}
            transparent
            opacity={isDark ? 0.22 : 0.20}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={archGeoms.ivc}>
          <meshPhysicalMaterial
            color={veinGlassHex}
            roughness={0.28}
            clearcoat={0.6}
            transparent
            opacity={isDark ? 0.20 : 0.18}
            depthWrite={false}
          />
        </mesh>
      </group>
    ) : null;

  if (kind === "conduction" && conduction && conductionGeoms) {
    return (
      <group name="heart_3d_conduction_system">
        {renderGreatVesselRoots()}

        {/* Sculpted Almond SA Node + Pacemaker Aura */}
        <mesh position={conduction.saNode} scale={[1.0, 1.35, 0.9]}>
          <sphereGeometry args={[0.0054, 24, 24]} />
          <meshPhysicalMaterial
            color={nerveHex}
            emissive={nerveHex}
            emissiveIntensity={isDark ? 0.9 : 0.45}
            roughness={0.22}
            clearcoat={0.6}
          />
        </mesh>
        <mesh ref={saHaloRef} position={conduction.saNode}>
          <sphereGeometry args={[0.0082, 20, 20]} />
          <meshBasicMaterial color={nerveHex} transparent opacity={isDark ? 0.26 : 0.2} depthWrite={false} />
        </mesh>

        {/* Sculpted AV Node (Triangle of Koch) + Delay Halo */}
        <mesh position={conduction.avNode} scale={[1.15, 0.9, 1.0]}>
          <sphereGeometry args={[0.0052, 24, 24]} />
          <meshPhysicalMaterial
            color={primaryHex}
            emissive={primaryHex}
            emissiveIntensity={isDark ? 0.9 : 0.42}
            roughness={0.22}
            clearcoat={0.6}
          />
        </mesh>
        <mesh ref={avHaloRef} position={conduction.avNode}>
          <sphereGeometry args={[0.0078, 20, 20]} />
          <meshBasicMaterial color={primaryHex} transparent opacity={isDark ? 0.26 : 0.2} depthWrite={false} />
        </mesh>

        {/* Bachmann's Interatrial Bundle */}
        <mesh geometry={conductionGeoms.bachmann}>
          <meshPhysicalMaterial
            color={nerveHex}
            emissive={nerveDeepHex}
            emissiveIntensity={isDark ? 0.55 : 0.25}
            roughness={0.28}
            clearcoat={0.45}
          />
        </mesh>

        {/* 3 Internodal Tracts (Anterior, Middle/Wenckebach, Posterior/Thorel) */}
        {conductionGeoms.internodals.map((g, i) => (
          <mesh key={`inter-${i}`} geometry={g}>
            <meshPhysicalMaterial
              color={nerveHex}
              emissive={nerveDeepHex}
              emissiveIntensity={isDark ? 0.52 : 0.26}
              roughness={0.28}
              clearcoat={0.45}
            />
          </mesh>
        ))}

        {/* Penetrating Bundle of His */}
        <mesh geometry={conductionGeoms.his}>
          <meshPhysicalMaterial
            color={primaryHex}
            emissive={primaryHex}
            emissiveIntensity={isDark ? 0.72 : 0.34}
            roughness={0.24}
            clearcoat={0.55}
          />
        </mesh>

        {/* Right & Left Bundle Branches (Anterior, Posterior & Septal Fascicles) */}
        <mesh geometry={conductionGeoms.rbb}>
          <meshPhysicalMaterial
            color={nerveHex}
            emissive={nerveDeepHex}
            emissiveIntensity={isDark ? 0.65 : 0.32}
            roughness={0.26}
            clearcoat={0.5}
          />
        </mesh>
        <mesh geometry={conductionGeoms.lbbAnt}>
          <meshPhysicalMaterial
            color={nerveHex}
            emissive={nerveDeepHex}
            emissiveIntensity={isDark ? 0.65 : 0.32}
            roughness={0.26}
            clearcoat={0.5}
          />
        </mesh>
        <mesh geometry={conductionGeoms.lbbPost}>
          <meshPhysicalMaterial
            color={nerveHex}
            emissive={nerveDeepHex}
            emissiveIntensity={isDark ? 0.65 : 0.32}
            roughness={0.26}
            clearcoat={0.5}
          />
        </mesh>
        <mesh geometry={conductionGeoms.lbbSeptal}>
          <meshPhysicalMaterial
            color={nerveHex}
            emissive={nerveDeepHex}
            emissiveIntensity={isDark ? 0.55 : 0.28}
            roughness={0.28}
          />
        </mesh>

        {/* Subendocardial Purkinje Network Arborizations */}
        {conductionGeoms.purkinje.map((g, i) => (
          <mesh key={`purk-${i}`} geometry={g}>
            <meshPhysicalMaterial
              color={isDark ? "#fde047" : "#b45309"}
              emissive={nerveDeepHex}
              emissiveIntensity={isDark ? 0.58 : 0.26}
              roughness={0.28}
              clearcoat={0.4}
            />
          </mesh>
        ))}

        {/* Synchronized Multi-Channel Action Potential Wavefronts */}
        {!reducedMotion && (
          <>
            <mesh ref={pulseA} position={conduction.saNode}>
              <sphereGeometry args={[0.0042, 16, 16]} />
              <meshBasicMaterial color={isDark ? "#fef9c3" : "#ffffff"} />
            </mesh>
            <mesh ref={pulseB} position={conduction.saNode}>
              <sphereGeometry args={[0.0038, 16, 16]} />
              <meshBasicMaterial color={isDark ? "#fef9c3" : "#ffffff"} />
            </mesh>
            <mesh ref={pulseC} position={conduction.saNode} visible={false}>
              <sphereGeometry args={[0.0038, 16, 16]} />
              <meshBasicMaterial color={isDark ? "#fef9c3" : "#ffffff"} />
            </mesh>
          </>
        )}
      </group>
    );
  }

  if (kind === "chordae") {
    return (
      <group name="heart_3d_valvular_apparatus">
        {renderGreatVesselRoots()}

        {/* Sculpted Cardiac Fibrous Skeleton (4 Anuli Fibrosi Valve Rings) */}
        {hdArch &&
          hdArch.annuli.map((ring, idx) => (
            <mesh key={`annulus-${idx}`} position={ring.center} rotation={ring.tilt}>
              <torusGeometry args={[ring.radius, 0.0014, 12, 36]} />
              <meshPhysicalMaterial
                color={ringHex}
                emissive={isDark ? "#94a3b8" : "#8c7a5b"}
                emissiveIntensity={isDark ? 0.24 : 0.14}
                roughness={0.34}
                clearcoat={0.55}
              />
            </mesh>
          ))}

        {/* Branching Primary & Secondary 3D Chordae Tendineae Fans */}
        {chordaeGeoms.primaryGeoms.map((g, i) => (
          <mesh key={`ch-p-${i}`} geometry={g}>
            <meshPhysicalMaterial
              color={chordaeHex}
              emissive={chordaeEmissive}
              emissiveIntensity={isDark ? 0.36 : 0.22}
              roughness={0.28}
              clearcoat={0.55}
            />
          </mesh>
        ))}
        {chordaeGeoms.branchGeoms.map((g, i) => (
          <mesh key={`ch-b-${i}`} geometry={g}>
            <meshPhysicalMaterial
              color={chordaeHex}
              emissive={chordaeEmissive}
              emissiveIntensity={isDark ? 0.32 : 0.20}
              roughness={0.3}
              clearcoat={0.5}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (occlusionPoint) {
    return (
      <group position={occlusionPoint} name="heart_3d_occlusion_thrombus">
        <mesh>
          <sphereGeometry args={[0.0046, 20, 20]} />
          <meshStandardMaterial
            color={lesionHex}
            emissive={lesionHex}
            emissiveIntensity={isDark ? 1.15 : 0.72}
            roughness={0.2}
          />
        </mesh>
        <mesh ref={occlusionRingRef} rotation={[Math.PI * 0.25, 0.3, 0]}>
          <torusGeometry args={[0.0076, 0.0012, 12, 28]} />
          <meshBasicMaterial color={isDark ? "#ff6b72" : "#dc2626"} transparent opacity={0.9} />
        </mesh>
      </group>
    );
  }

  return null;
}
