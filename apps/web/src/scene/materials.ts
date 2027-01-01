import * as THREE from "three";
import type { ManifestOrgan, SystemSlug } from "../data/types";

export interface MaterialPool {
  bone: THREE.MeshPhysicalMaterial;
  tooth: THREE.MeshPhysicalMaterial;
  cartilage: THREE.MeshPhysicalMaterial;
  ligament: THREE.MeshStandardMaterial;
  muscle: THREE.MeshPhysicalMaterial;
  tendon: THREE.MeshPhysicalMaterial;
  fascia: THREE.MeshPhysicalMaterial;
  bursa: THREE.MeshPhysicalMaterial;
  heart: THREE.MeshPhysicalMaterial;
  artery: THREE.MeshPhysicalMaterial;
  vein: THREE.MeshPhysicalMaterial;
  brain: THREE.MeshPhysicalMaterial;
  spinalCord: THREE.MeshPhysicalMaterial;
  meninges: THREE.MeshStandardMaterial;
  nerve: THREE.MeshPhysicalMaterial;
  lung: THREE.MeshPhysicalMaterial;
  pleura: THREE.MeshPhysicalMaterial;
  airway: THREE.MeshPhysicalMaterial;
  liver: THREE.MeshPhysicalMaterial;
  gallbladder: THREE.MeshPhysicalMaterial;
  digestive: THREE.MeshPhysicalMaterial;
  kidney: THREE.MeshPhysicalMaterial;
  urinary: THREE.MeshPhysicalMaterial;
  reproductive: THREE.MeshPhysicalMaterial;
  endocrine: THREE.MeshPhysicalMaterial;
  spleen: THREE.MeshPhysicalMaterial;
  lymph: THREE.MeshPhysicalMaterial;
  skin: THREE.MeshPhysicalMaterial;
  quizTarget: THREE.MeshStandardMaterial;
  quizCorrect: THREE.MeshStandardMaterial;
  quizWrong: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export type MaterialKey = keyof Omit<MaterialPool, "dispose">;

function makeCanvasBump(kind: "muscle" | "bone" | "myocardium"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return null;
  let ctx: CanvasRenderingContext2D | null = null;
  const size = kind === "myocardium" ? 256 : 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  try {
    ctx = c.getContext("2d");
  } catch {
    return null;
  }
  if (!ctx) return null;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  if (kind === "muscle") {
    for (let x = 0; x < size; x += 2) {
      const shade = 112 + Math.round(Math.sin(x * 0.5) * 22 + ((x * 37) % 15) - 7);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, 0, 1, size);
    }
  } else if (kind === "myocardium") {
    // Rich multi-octave helical cardiac muscle fiber weave + sub-epicardial capillary micro-relief
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * Math.PI * 2;
        const v = (y / size) * Math.PI * 2;
        const helical = Math.sin(u * 14 + v * 9) * 24 + Math.sin(u * 28 + v * 17) * 11;
        const crossWeave = Math.cos(u * 7 - v * 12) * 14;
        const organic = Math.sin(u * 3 + Math.cos(v * 4) * 1.4) * 16;
        const grain = (((x * 73856093) ^ (y * 19349663)) & 15) - 7;
        const shade = Math.max(48, Math.min(218, Math.round(128 + helical + crossWeave + organic + grain)));
        const idx = (y * size + x) * 4;
        d[idx] = shade;
        d[idx + 1] = shade;
        d[idx + 2] = shade;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  } else {
    for (let i = 0; i < 800; i++) {
      const x = (i * 53) % size;
      const y = (i * 97) % size;
      const v = 116 + ((i * 29) % 26);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === "muscle" ? 4 : kind === "myocardium" ? 4 : 2, kind === "myocardium" ? 4 : 2);
  return tex;
}

/**
 * Generates a high-detail tangent-space normal map from a height canvas so
 * myocardium and valves read as richly sculpted living biological tissue under
 * close-up clinical lighting instead of smooth plastic.
 */
function makeMyocardiumNormalMap(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return null;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = c.getContext("2d");
  } catch {
    return null;
  }
  if (!ctx) return null;

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const fiber = Math.sin(u * 16 + v * 10 + Math.sin(v * 3) * 0.7) * 0.52;
      const fascicle = Math.cos(u * 6 - v * 9) * 0.28;
      const micro = Math.sin(u * 32 + v * 22) * 0.2;
      height[y * size + x] = fiber + fascicle + micro;
    }
  }

  const img = ctx.createImageData(size, size);
  const d = img.data;
  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (height[y * size + xp] - height[y * size + xm]) * strength;
      const dy = (height[yp * size + x] - height[ym * size + x]) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export type TissueDetailProfile =
  | "cardiac"
  | "vascular"
  | "muscle"
  | "tendon"
  | "bone"
  | "brain"
  | "nerve"
  | "viscera"
  | "lung"
  | "lymph"
  | "cartilage";

export interface WorldSpaceTissueOptions {
  profile?: TissueDetailProfile;
  fiberScale?: number;
  detailStrength?: number;
  subsurfaceHex?: string;
  subsurfaceStrength?: number;
  rimPower?: number;
  normalPerturbScale?: number;
  roughnessAmp?: number;
  cavityStrength?: number;
}

const TISSUE_HEIGHT_SNIPPET: Record<TissueDetailProfile, string> = {
  cardiac: `
          float helical = sin(ap.x * 1.15 + ap.y * 0.85 + sin(ap.z * 0.9) * 1.4);
          float crossFiber = cos(ap.y * 1.6 - ap.z * 1.2 + sin(ap.x * 0.7));
          float macroMottle = sin(ap.x * 0.28 + ap.z * 0.24) * cos(ap.y * 0.31 - ap.x * 0.19);
          float anatTissueHeight = helical * 0.48 + crossFiber * 0.24 + macroMottle * 0.28;`,
  vascular: `
          float vesselRing = sin(ap.y * 1.45 + sin(ap.x * 0.65 + ap.z * 0.65) * 1.1);
          float axialFlow = cos((ap.x * 0.9 - ap.z * 0.85) * 1.35 + sin(ap.y * 0.4));
          float vesselMottle = sin(ap.x * 0.35 + ap.y * 0.27) * cos(ap.z * 0.33);
          float anatTissueHeight = vesselRing * 0.44 + axialFlow * 0.30 + vesselMottle * 0.26;`,
  muscle: `
          float warp = sin(ap.y * 0.24 + ap.z * 0.38) * 1.8 + cos(ap.x * 0.22 - ap.y * 0.18) * 1.2;
          float striation = sin((ap.x * 2.1 + ap.z * 1.95) + warp);
          float fineFiber = sin((ap.x * 4.3 - ap.z * 3.8) + warp * 1.4) * 0.42;
          float fascicle = cos(ap.x * 0.48 + ap.z * 0.44 + sin(ap.y * 0.16)) * 0.38;
          float anatTissueHeight = striation * 0.46 + fineFiber * 0.26 + fascicle * 0.28;`,
  tendon: `
          float warp = sin(ap.y * 0.18 + ap.z * 0.25) * 0.9;
          float collagen = sin((ap.x * 2.8 + ap.z * 2.6) + warp);
          float microSheen = cos((ap.x * 5.2 - ap.z * 4.7) + warp * 1.3);
          float anatTissueHeight = collagen * 0.58 + microSheen * 0.28 + sin(ap.y * 0.35) * 0.14;`,
  bone: `
          float grainA = sin(ap.x * 1.7 + cos(ap.y * 1.9 + ap.z * 1.5)) * cos(ap.z * 1.8 - sin(ap.x * 1.4));
          float grainB = sin(ap.x * 3.4 - ap.y * 2.9 + ap.z * 3.1) * 0.45;
          float lamella = cos(ap.y * 0.42 + sin(ap.x * 0.32 + ap.z * 0.36)) * 0.35;
          float anatTissueHeight = grainA * 0.45 + grainB * 0.30 + lamella * 0.25;`,
  brain: `
          float gyralFold = sin(ap.x * 0.62 + sin(ap.y * 0.58 + ap.z * 0.54) * 1.65);
          float pialWeb = cos(ap.x * 2.2 - ap.z * 2.1 + sin(ap.y * 1.8) * 1.3);
          float sulcalVar = sin(ap.y * 0.45 - ap.z * 0.52) * cos(ap.x * 0.48 + ap.y * 0.37);
          float anatTissueHeight = gyralFold * 0.44 + pialWeb * 0.22 + sulcalVar * 0.34;`,
  nerve: `
          float axonBand = sin((ap.x * 2.4 + ap.z * 2.2) + sin(ap.y * 0.45) * 1.1);
          float ranvier = cos(ap.y * 1.35 + sin(ap.x * 0.7)) * 0.35;
          float anatTissueHeight = axonBand * 0.62 + ranvier * 0.24 + sin(ap.x * 0.5 - ap.z * 0.5) * 0.14;`,
  viscera: `
          float lobuleA = sin(ap.x * 1.15 + cos(ap.z * 1.05)) * cos(ap.y * 1.12 + sin(ap.x * 0.95));
          float lobuleB = sin(ap.z * 2.15 - ap.x * 1.85 + cos(ap.y * 2.05)) * 0.4;
          float serosaMottle = sin(ap.x * 0.34 + ap.y * 0.29 - ap.z * 0.31);
          float anatTissueHeight = lobuleA * 0.50 + lobuleB * 0.24 + serosaMottle * 0.26;`,
  lung: `
          float p1 = sin(ap.x * 1.35) * cos(ap.y * 1.35) + sin(ap.y * 1.35) * cos(ap.z * 1.35) + sin(ap.z * 1.35) * cos(ap.x * 1.35);
          float alveol = sin(ap.x * 2.9 + ap.z * 2.6) * cos(ap.y * 2.8 - ap.x * 2.4);
          float anatTissueHeight = clamp(p1 * 0.38, -0.8, 0.8) + alveol * 0.28;`,
  lymph: `
          float follicle = sin(ap.x * 1.65 + cos(ap.y * 1.55)) * sin(ap.z * 1.6 + cos(ap.x * 1.45));
          float capsule = cos(ap.y * 0.6 + ap.z * 0.55) * 0.3;
          float anatTissueHeight = follicle * 0.65 + capsule * 0.35;`,
  cartilage: `
          float chondro = sin(ap.x * 0.9 + ap.y * 0.85) * cos(ap.z * 0.92 - ap.x * 0.72);
          float pearl = sin(ap.y * 1.8 + sin(ap.x * 0.6 + ap.z * 0.6));
          float anatTissueHeight = chondro * 0.55 + pearl * 0.45;`,
};

/**
 * Injects UV-free 3D world-space procedural anatomical tissue micro-detail,
 * guarded Mikkelsen dFdx/dFdy screen-space normal perturbation, optional
 * cavity/foramen curvature depth, and biological Fresnel rim sheen directly
 * into MeshPhysicalMaterial / MeshStandardMaterial so UV-less medical GLBs
 * (TEXCOORD_0 = 0) render with flagship surgical realism in Light & Dark Mode.
 */
export function applyWorldSpaceAnatomicalDetail(
  mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
  cacheTag: string,
  fiberScaleOrOpts: number | WorldSpaceTissueOptions = 145.0,
  detailStrengthArg = 0.14,
  subsurfaceHexArg = "#c94a5a",
  subsurfaceStrengthArg = 0.22
) {
  const opts: WorldSpaceTissueOptions =
    typeof fiberScaleOrOpts === "number"
      ? {
          profile: "cardiac",
          fiberScale: fiberScaleOrOpts,
          detailStrength: detailStrengthArg,
          subsurfaceHex: subsurfaceHexArg,
          subsurfaceStrength: subsurfaceStrengthArg,
        }
      : fiberScaleOrOpts;

  const profile: TissueDetailProfile = opts.profile ?? "cardiac";
  const fiberScale = opts.fiberScale ?? 145.0;
  const detailStrength = opts.detailStrength ?? 0.14;
  const subsurfaceHex = opts.subsurfaceHex ?? "#c94a5a";
  const subsurfaceStrength = opts.subsurfaceStrength ?? 0.22;
  const rimPower = opts.rimPower ?? 2.25;
  const normalPerturbScale = opts.normalPerturbScale ?? 0.013;
  const roughnessAmp = opts.roughnessAmp ?? 0.06;
  const cavityStrength = opts.cavityStrength ?? 0.0;

  const sssColor = new THREE.Color(subsurfaceHex);
  const heightExpr = TISSUE_HEIGHT_SNIPPET[profile];

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFiberScale = { value: fiberScale };
    shader.uniforms.uDetailStrength = { value: detailStrength };
    shader.uniforms.uSubsurfaceColor = { value: sssColor };
    shader.uniforms.uSubsurfaceStrength = { value: subsurfaceStrength };
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uNormalPerturbScale = { value: normalPerturbScale };
    shader.uniforms.uRoughnessAmp = { value: roughnessAmp };
    shader.uniforms.uCavityStrength = { value: cavityStrength };

    shader.vertexShader =
      `varying vec3 vAnatWorldPos;\n` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvec4 anatWp = modelMatrix * vec4(transformed, 1.0);\nvAnatWorldPos = anatWp.xyz;`
      );

    shader.fragmentShader =
      `varying vec3 vAnatWorldPos;\nuniform float uFiberScale;\nuniform float uDetailStrength;\nuniform vec3 uSubsurfaceColor;\nuniform float uSubsurfaceStrength;\nuniform float uRimPower;\nuniform float uNormalPerturbScale;\nuniform float uRoughnessAmp;\nuniform float uCavityStrength;\n` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec3 ap = vAnatWorldPos * uFiberScale;
          ${heightExpr}
          diffuseColor.rgb *= (1.0 + anatTissueHeight * uDetailStrength);
          `
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor - anatTissueHeight * uRoughnessAmp, 0.12, 0.84);
          `
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          float anatCavity = 0.0;
          {
            vec3 dPosX = dFdx(vViewPosition);
            vec3 dPosY = dFdy(vViewPosition);
            vec3 r1 = cross(dPosY, normal);
            vec3 r2 = cross(normal, dPosX);
            float det = dot(dPosX, r1);
            float lenX = length(dPosX);
            float lenY = length(dPosY);
            float pixelSpan = max(lenX, lenY);
            float detailFade = 1.0 - smoothstep(0.0025, 0.012, pixelSpan);
            if (abs(det) > 1e-10 && detailFade > 0.001) {
              float dHx = dFdx(anatTissueHeight);
              float dHy = dFdy(anatTissueHeight);
              vec3 surfGrad = sign(det) * (dHx * r1 + dHy * r2);
              normal = normalize(abs(det) * normal - surfGrad * (uDetailStrength * uNormalPerturbScale * detailFade));
            }
            if (uCavityStrength > 0.001 && detailFade > 0.001) {
              float curvX = lenX > 1e-5 ? dot(dFdx(normal), dPosX) / (lenX + 0.008) : 0.0;
              float curvY = lenY > 1e-5 ? dot(dFdy(normal), dPosY) / (lenY + 0.008) : 0.0;
              anatCavity = clamp((curvX + curvY) * uCavityStrength * detailFade, -0.14, 0.28);
            }
          }
          `
        )
        .replace(
          "#include <opaque_fragment>",
          `
          if (uCavityStrength > 0.001) {
            outgoingLight *= (1.0 - anatCavity);
          }
          float anatRim = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), uRimPower);
          outgoingLight += uSubsurfaceColor * anatRim * uSubsurfaceStrength;
          #include <opaque_fragment>
          `
        );
  };
  mat.customProgramCacheKey = () =>
    `anat_tissue_v3_${profile}_${cacheTag}_${fiberScale}_${detailStrength}_${cavityStrength}`;
  mat.userData.tissueProfile = profile;
}

/**
 * Three.js Material.clone() does not copy onBeforeCompile or customProgramCacheKey.
 * Preserving them ensures highlighted, hovered, or semi-transparent meshes keep
 * their UV-free 3D world-space anatomical micro-detail.
 */
export function preserveWorldSpaceDetail(
  source: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  target: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial
) {
  if (source.userData?.tissueProfile) {
    target.onBeforeCompile = source.onBeforeCompile;
    target.customProgramCacheKey = source.customProgramCacheKey;
    target.userData.tissueProfile = source.userData.tissueProfile;
  }
}

export function createMaterialPool(): MaterialPool {
  const muscleBump = makeCanvasBump("muscle");
  const boneBump = makeCanvasBump("bone");
  const myocardiumBump = makeCanvasBump("myocardium");
  const myocardiumNormal = makeMyocardiumNormalMap();

  const heartMat = new THREE.MeshPhysicalMaterial({
    color: "#8f1f29",
    roughness: 0.26,
    metalness: 0.03,
    clearcoat: 0.78,
    clearcoatRoughness: 0.16,
    ior: 1.44,
    sheen: 0.5,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color("#ed808a"),
    bumpMap: myocardiumBump,
    bumpScale: 0.0028,
    normalMap: myocardiumNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(heartMat, "base_heart", {
    profile: "cardiac",
    fiberScale: 165.0,
    detailStrength: 0.16,
    subsurfaceHex: "#db4f60",
    subsurfaceStrength: 0.26,
    rimPower: 2.25,
    normalPerturbScale: 0.014,
    roughnessAmp: 0.07,
  });

  const boneMat = new THREE.MeshPhysicalMaterial({
    color: "#ebe1cd",
    roughness: 0.48,
    metalness: 0.01,
    clearcoat: 0.16,
    clearcoatRoughness: 0.45,
    sheen: 0.22,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color("#faf2e1"),
    bumpMap: boneBump,
    bumpScale: 0.0014,
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(boneMat, "base_bone", {
    profile: "bone",
    fiberScale: 155.0,
    detailStrength: 0.085,
    subsurfaceHex: "#f5ebd5",
    subsurfaceStrength: 0.11,
    rimPower: 2.6,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.05,
    cavityStrength: 0.34,
  });

  const toothMat = new THREE.MeshPhysicalMaterial({
    color: "#f4f0e8",
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.68,
    clearcoatRoughness: 0.14,
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(toothMat, "base_tooth", {
    profile: "bone",
    fiberScale: 240.0,
    detailStrength: 0.04,
    subsurfaceHex: "#ffffff",
    subsurfaceStrength: 0.12,
    rimPower: 2.5,
    normalPerturbScale: 0.008,
    roughnessAmp: 0.03,
    cavityStrength: 0.22,
  });

  const cartilageMat = new THREE.MeshPhysicalMaterial({
    color: "#c2d7e5",
    roughness: 0.28,
    metalness: 0.01,
    clearcoat: 0.46,
    clearcoatRoughness: 0.2,
    sheen: 0.32,
    sheenColor: new THREE.Color("#eaf6ff"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(cartilageMat, "base_cartilage", {
    profile: "cartilage",
    fiberScale: 140.0,
    detailStrength: 0.075,
    subsurfaceHex: "#a8d8f5",
    subsurfaceStrength: 0.22,
    rimPower: 2.15,
    normalPerturbScale: 0.01,
    roughnessAmp: 0.05,
  });

  const ligamentMat = new THREE.MeshStandardMaterial({
    color: "#ded8cc",
    roughness: 0.5,
    metalness: 0.02,
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(ligamentMat, "base_ligament", {
    profile: "tendon",
    fiberScale: 190.0,
    detailStrength: 0.09,
    subsurfaceHex: "#f4efe4",
    subsurfaceStrength: 0.14,
    rimPower: 2.3,
    normalPerturbScale: 0.013,
    roughnessAmp: 0.06,
  });

  const muscleMat = new THREE.MeshPhysicalMaterial({
    color: "#a8383f",
    roughness: 0.4,
    metalness: 0.02,
    sheen: 0.52,
    sheenRoughness: 0.46,
    sheenColor: new THREE.Color("#f09498"),
    clearcoat: 0.28,
    clearcoatRoughness: 0.34,
    bumpMap: muscleBump,
    bumpScale: 0.0025,
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(muscleMat, "base_muscle", {
    profile: "muscle",
    fiberScale: 135.0,
    detailStrength: 0.155,
    subsurfaceHex: "#df5862",
    subsurfaceStrength: 0.22,
    rimPower: 2.25,
    normalPerturbScale: 0.016,
    roughnessAmp: 0.08,
    cavityStrength: 0.16,
  });

  const tendonMat = new THREE.MeshPhysicalMaterial({
    color: "#e6ddd2",
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.32,
    clearcoatRoughness: 0.26,
    sheen: 0.58,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color("#ffffff"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(tendonMat, "base_tendon", {
    profile: "tendon",
    fiberScale: 210.0,
    detailStrength: 0.11,
    subsurfaceHex: "#f7f3ec",
    subsurfaceStrength: 0.18,
    rimPower: 2.15,
    normalPerturbScale: 0.014,
    roughnessAmp: 0.06,
  });

  const bursaMat = new THREE.MeshPhysicalMaterial({
    color: "#c6dae6",
    roughness: 0.26,
    clearcoat: 0.48,
    clearcoatRoughness: 0.2,
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(bursaMat, "base_bursa", {
    profile: "cartilage",
    fiberScale: 160.0,
    detailStrength: 0.07,
    subsurfaceHex: "#bce2f7",
    subsurfaceStrength: 0.2,
    rimPower: 2.1,
    normalPerturbScale: 0.01,
    roughnessAmp: 0.05,
  });

  // Vivid oxygenated arterial crimson with glossy wet clearcoat & strong Fresnel rim
  // so hair-thin arterial branches catch crisp specular edge light in Light & Dark Mode
  const arteryMat = new THREE.MeshPhysicalMaterial({
    color: "#d12634",
    roughness: 0.24,
    metalness: 0.03,
    clearcoat: 0.82,
    clearcoatRoughness: 0.15,
    ior: 1.45,
    sheen: 0.45,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color("#ff8590"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(arteryMat, "base_artery", {
    profile: "vascular",
    fiberScale: 220.0,
    detailStrength: 0.1,
    subsurfaceHex: "#ff6674",
    subsurfaceStrength: 0.34,
    rimPower: 1.85,
    normalPerturbScale: 0.011,
    roughnessAmp: 0.06,
  });

  // Vivid clinical royal-cobalt/cerulean venous blue (never muddy dark navy!)
  // with high-gloss wet vascular clearcoat & cerulean Fresnel rim edge catch
  const veinMat = new THREE.MeshPhysicalMaterial({
    color: "#2c72cf",
    roughness: 0.24,
    metalness: 0.03,
    clearcoat: 0.84,
    clearcoatRoughness: 0.14,
    ior: 1.45,
    sheen: 0.5,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color("#88ccff"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(veinMat, "base_vein", {
    profile: "vascular",
    fiberScale: 220.0,
    detailStrength: 0.1,
    subsurfaceHex: "#62b6ff",
    subsurfaceStrength: 0.38,
    rimPower: 1.8,
    normalPerturbScale: 0.011,
    roughnessAmp: 0.06,
  });

  // Cerebral cortex & cerebellum with distinct gyral/sulcal depth & pial clearcoat
  const brainMat = new THREE.MeshPhysicalMaterial({
    color: "#dfb9aa",
    roughness: 0.38,
    metalness: 0.01,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    sheen: 0.34,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color("#fae5db"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(brainMat, "base_brain", {
    profile: "brain",
    fiberScale: 150.0,
    detailStrength: 0.125,
    subsurfaceHex: "#f0b4a2",
    subsurfaceStrength: 0.22,
    rimPower: 2.2,
    normalPerturbScale: 0.014,
    roughnessAmp: 0.07,
    cavityStrength: 0.38,
  });

  const spinalCordMat = new THREE.MeshPhysicalMaterial({
    color: "#e6d8bc",
    roughness: 0.38,
    metalness: 0.01,
    clearcoat: 0.38,
    clearcoatRoughness: 0.26,
    sheen: 0.38,
    sheenColor: new THREE.Color("#faf3e4"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(spinalCordMat, "base_spinal_cord", {
    profile: "nerve",
    fiberScale: 185.0,
    detailStrength: 0.095,
    subsurfaceHex: "#f7e6bc",
    subsurfaceStrength: 0.22,
    rimPower: 2.1,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.05,
    cavityStrength: 0.2,
  });

  const meningesMat = new THREE.MeshStandardMaterial({
    color: "#cfd4dc",
    roughness: 0.48,
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(meningesMat, "base_meninges", {
    profile: "tendon",
    fiberScale: 170.0,
    detailStrength: 0.07,
    subsurfaceHex: "#e6ecf5",
    subsurfaceStrength: 0.16,
    rimPower: 2.2,
    normalPerturbScale: 0.01,
    roughnessAmp: 0.05,
  });

  // Peripheral nerves: warm golden-ochre with high-gloss myelin clearcoat & ivory-gold Fresnel rim
  // so hair-thin peripheral nerve twigs never vanish against muscle or bone
  const nerveMat = new THREE.MeshPhysicalMaterial({
    color: "#d4a224",
    roughness: 0.3,
    metalness: 0.02,
    clearcoat: 0.64,
    clearcoatRoughness: 0.2,
    sheen: 0.48,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color("#fff0b5"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(nerveMat, "base_nerve", {
    profile: "nerve",
    fiberScale: 225.0,
    detailStrength: 0.095,
    subsurfaceHex: "#ffe17d",
    subsurfaceStrength: 0.34,
    rimPower: 1.85,
    normalPerturbScale: 0.011,
    roughnessAmp: 0.06,
  });

  // Viscera with distinct wet serosal clearcoat, organic micro-relief, and warm SSS rim depth
  const lungMat = new THREE.MeshPhysicalMaterial({
    color: "#ce8e95",
    roughness: 0.46,
    metalness: 0.01,
    clearcoat: 0.34,
    clearcoatRoughness: 0.32,
    sheen: 0.38,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color("#f5c8cd"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(lungMat, "base_lung", {
    profile: "lung",
    fiberScale: 130.0,
    detailStrength: 0.125,
    subsurfaceHex: "#f09fa8",
    subsurfaceStrength: 0.24,
    rimPower: 2.15,
    normalPerturbScale: 0.014,
    roughnessAmp: 0.07,
    cavityStrength: 0.18,
  });

  const airwayMat = new THREE.MeshPhysicalMaterial({
    color: "#c8d7e2",
    roughness: 0.32,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    sheen: 0.28,
    sheenColor: new THREE.Color("#e8f3fa"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(airwayMat, "base_airway", {
    profile: "cartilage",
    fiberScale: 180.0,
    detailStrength: 0.09,
    subsurfaceHex: "#b5dcf2",
    subsurfaceStrength: 0.2,
    rimPower: 2.15,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.05,
  });

  const liverMat = new THREE.MeshPhysicalMaterial({
    color: "#803029",
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.76,
    clearcoatRoughness: 0.15,
    ior: 1.44,
    sheen: 0.32,
    sheenColor: new THREE.Color("#c96b62"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(liverMat, "base_liver", {
    profile: "viscera",
    fiberScale: 140.0,
    detailStrength: 0.12,
    subsurfaceHex: "#c94c42",
    subsurfaceStrength: 0.26,
    rimPower: 2.15,
    normalPerturbScale: 0.013,
    roughnessAmp: 0.06,
  });

  const gallbladderMat = new THREE.MeshPhysicalMaterial({
    color: "#5d8848",
    roughness: 0.26,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
    sheen: 0.3,
    sheenColor: new THREE.Color("#a5d68a"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(gallbladderMat, "base_gallbladder", {
    profile: "viscera",
    fiberScale: 175.0,
    detailStrength: 0.11,
    subsurfaceHex: "#87c967",
    subsurfaceStrength: 0.26,
    rimPower: 2.05,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.06,
  });

  const digestiveMat = new THREE.MeshPhysicalMaterial({
    color: "#cb8b6f",
    roughness: 0.32,
    clearcoat: 0.56,
    clearcoatRoughness: 0.22,
    sheen: 0.32,
    sheenColor: new THREE.Color("#f0beaa"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(digestiveMat, "base_digestive", {
    profile: "viscera",
    fiberScale: 125.0,
    detailStrength: 0.115,
    subsurfaceHex: "#e89c80",
    subsurfaceStrength: 0.24,
    rimPower: 2.15,
    normalPerturbScale: 0.013,
    roughnessAmp: 0.07,
    cavityStrength: 0.16,
  });

  const kidneyMat = new THREE.MeshPhysicalMaterial({
    color: "#8f3f38",
    roughness: 0.24,
    clearcoat: 0.72,
    clearcoatRoughness: 0.17,
    ior: 1.43,
    sheen: 0.34,
    sheenColor: new THREE.Color("#d97e75"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(kidneyMat, "base_kidney", {
    profile: "viscera",
    fiberScale: 165.0,
    detailStrength: 0.12,
    subsurfaceHex: "#d65d54",
    subsurfaceStrength: 0.26,
    rimPower: 2.1,
    normalPerturbScale: 0.013,
    roughnessAmp: 0.06,
  });

  const urinaryMat = new THREE.MeshPhysicalMaterial({
    color: "#d19b74",
    roughness: 0.34,
    clearcoat: 0.46,
    clearcoatRoughness: 0.24,
    sheen: 0.28,
    sheenColor: new THREE.Color("#f2caa9"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(urinaryMat, "base_urinary", {
    profile: "viscera",
    fiberScale: 160.0,
    detailStrength: 0.1,
    subsurfaceHex: "#e8b389",
    subsurfaceStrength: 0.22,
    rimPower: 2.15,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.06,
  });

  const reproductiveMat = new THREE.MeshPhysicalMaterial({
    color: "#c26c86",
    roughness: 0.3,
    clearcoat: 0.56,
    clearcoatRoughness: 0.22,
    sheen: 0.36,
    sheenColor: new THREE.Color("#f2a6be"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(reproductiveMat, "base_reproductive", {
    profile: "viscera",
    fiberScale: 155.0,
    detailStrength: 0.11,
    subsurfaceHex: "#eb89a7",
    subsurfaceStrength: 0.25,
    rimPower: 2.1,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.06,
  });

  const endocrineMat = new THREE.MeshPhysicalMaterial({
    color: "#9968b8",
    roughness: 0.32,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
    sheen: 0.36,
    sheenColor: new THREE.Color("#d5b0ed"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(endocrineMat, "base_endocrine", {
    profile: "viscera",
    fiberScale: 195.0,
    detailStrength: 0.11,
    subsurfaceHex: "#c996eb",
    subsurfaceStrength: 0.28,
    rimPower: 2.0,
    normalPerturbScale: 0.012,
    roughnessAmp: 0.06,
  });

  const spleenMat = new THREE.MeshPhysicalMaterial({
    color: "#782b3b",
    roughness: 0.24,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    ior: 1.44,
    sheen: 0.34,
    sheenColor: new THREE.Color("#c96b80"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(spleenMat, "base_spleen", {
    profile: "viscera",
    fiberScale: 165.0,
    detailStrength: 0.125,
    subsurfaceHex: "#c94b68",
    subsurfaceStrength: 0.28,
    rimPower: 2.1,
    normalPerturbScale: 0.013,
    roughnessAmp: 0.06,
  });

  // Lymphatics: vivid botanical emerald with glossy wet clearcoat & luminous mint Fresnel rim
  // so hair-thin lymphatic ducts and small lymph nodes stand out cleanly in Light & Dark Mode
  const lymphMat = new THREE.MeshPhysicalMaterial({
    color: "#44a866",
    roughness: 0.3,
    metalness: 0.02,
    clearcoat: 0.62,
    clearcoatRoughness: 0.2,
    sheen: 0.44,
    sheenColor: new THREE.Color("#9cf5b8"),
    shadowSide: THREE.FrontSide,
  });
  applyWorldSpaceAnatomicalDetail(lymphMat, "base_lymph", {
    profile: "lymph",
    fiberScale: 215.0,
    detailStrength: 0.105,
    subsurfaceHex: "#80f0a8",
    subsurfaceStrength: 0.34,
    rimPower: 1.85,
    normalPerturbScale: 0.011,
    roughnessAmp: 0.06,
  });

  const pool: Omit<MaterialPool, "dispose"> = {
    bone: boneMat,
    tooth: toothMat,
    cartilage: cartilageMat,
    ligament: ligamentMat,
    muscle: muscleMat,
    tendon: tendonMat,
    fascia: new THREE.MeshPhysicalMaterial({
      color: "#ece5dc",
      roughness: 0.48,
      metalness: 0.01,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    bursa: bursaMat,
    heart: heartMat,
    artery: arteryMat,
    vein: veinMat,
    brain: brainMat,
    spinalCord: spinalCordMat,
    meninges: meningesMat,
    nerve: nerveMat,
    lung: lungMat,
    pleura: new THREE.MeshPhysicalMaterial({
      color: "#dde6ee",
      roughness: 0.35,
      metalness: 0.0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    airway: airwayMat,
    liver: liverMat,
    gallbladder: gallbladderMat,
    digestive: digestiveMat,
    kidney: kidneyMat,
    urinary: urinaryMat,
    reproductive: reproductiveMat,
    endocrine: endocrineMat,
    spleen: spleenMat,
    lymph: lymphMat,
    skin: new THREE.MeshPhysicalMaterial({
      color: "#d9b49b",
      roughness: 0.64,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    quizTarget: new THREE.MeshStandardMaterial({
      color: "#e6a72e",
      emissive: "#a16808",
      emissiveIntensity: 0.48,
      roughness: 0.32,
    }),
    quizCorrect: new THREE.MeshStandardMaterial({
      color: "#22a06b",
      emissive: "#106844",
      emissiveIntensity: 0.42,
      roughness: 0.32,
    }),
    quizWrong: new THREE.MeshStandardMaterial({
      color: "#d93d3d",
      emissive: "#8c1818",
      emissiveIntensity: 0.42,
      roughness: 0.32,
    }),
  };

  return {
    ...pool,
    dispose: () => {
      muscleBump?.dispose();
      boneBump?.dispose();
      myocardiumBump?.dispose();
      myocardiumNormal?.dispose();
      Object.values(pool).forEach((m) => m.dispose());
    },
  };
}

/**
 * Classifies every real Z-Anatomy / HuBMAP mesh into its accurate biological
 * PBR tissue material using system + anatomical nomenclature + hierarchy path.
 */
export function resolveTissueMaterialKey(system: SystemSlug, organ?: ManifestOrgan, fallbackName = ""): MaterialKey {
  const hay = `${organ?.name_en ?? fallbackName} ${organ?.ta2_latin ?? ""} ${(organ?.path ?? []).join(" ")}`.toLowerCase();

  if (system === "skeletal") {
    if (/\b(incisor|canine|premolar|molar|tooth|teeth|dens)\b/.test(hay)) return "tooth";
    if (/cartilage|menisc|symphysis|intervertebral disc/.test(hay)) return "cartilage";
    if (/ligament|membrane|capsule/.test(hay)) return "ligament";
    return "bone";
  }
  if (system === "articular") {
    if (/cartilage|menisc|labrum/.test(hay)) return "cartilage";
    if (/bursa/.test(hay)) return "bursa";
    return "ligament";
  }
  if (system === "muscular") {
    if (/tensor fasciae latae/.test(hay)) return "muscle";
    if (/bursa|synovial sheath/.test(hay)) return "bursa";
    if (
      /investing.*fascia|(pectoral|deltoid|brachial|antebrachial|crural|popliteal|masseteric|temporal)\s+fascia|\bfascia lata\b/.test(
        hay
      )
    ) {
      return "fascia";
    }
    if (/tendon|aponeurosis|fascia|retinaculum|sheath|septum|linea alba/.test(hay)) return "tendon";
    return "muscle";
  }
  if (system === "cardiovascular") {
    if (
      /atrium|ventricle|myocard|epicard|endocard|pericard|valve|leaflet|cusp|chordae|papillary|septum of heart|auricle|trabecul|fossa ovalis|conus arteriosus/.test(
        hay
      )
    ) {
      return "heart";
    }
    if (/vein|vena|venous|sinus|venule|saphenous|jugular|azygos|hemiazygos|portal|cava|basilic|cephalic|pampiniform|vorticose|schlemm/.test(hay)) return "vein";
    return "artery";
  }
  if (system === "nervous") {
    if (/dura|arachnoid|pia|mening|tentorium|falx/.test(hay)) return "meninges";
    if (/spinal cord|anterior horn|posterior horn|lateral horn|cauda equina|filum terminale|central canal/.test(hay)) {
      return "spinalCord";
    }
    if (/cerebr|cortex|gyrus|sulcus|cerebell|hippocamp|amygdala|thalam|striat|brain|pons|medulla|midbrain|ventricle|corpus callosum|fornix|putamen|caudate|insula/.test(hay)) {
      return "brain";
    }
    return "nerve";
  }
  if (system === "respiratory") {
    if (/pleura/.test(hay)) return "pleura";
    if (/lung|lobe|pulmo/.test(hay)) return "lung";
    return "airway";
  }
  if (system === "digestive") {
    if (/liver|hepat/.test(hay)) return "liver";
    if (/gallbladder|biliar|cystic duct|bile/.test(hay)) return "gallbladder";
    return "digestive";
  }
  if (system === "renal") {
    if (/kidney|renal cortex|renal pyramid|renal column|renal papilla|hilum of kidney/.test(hay)) return "kidney";
    return "urinary";
  }
  if (system === "reproductive") return "reproductive";
  if (system === "endocrine") return "endocrine";
  if (system === "lymphatic") {
    if (/spleen|splenic/.test(hay)) return "spleen";
    return "lymph";
  }
  return "skin";
}

/**
 * High-visibility non-destructive selection highlight:
 * - Warm amber-gold for bones, muscles, vessels, and organs.
 * - Complementary clinical cyan-blue for nervous system structures so selected
 *   yellow/ochre nerves pop unmistakably against unselected neighboring nerves.
 */
export function getSelectionHighlightMaterial(
  baseMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[],
  isHover = false,
  useCyanHighlight = false
): THREE.MeshStandardMaterial {
  const key = `sel_${useCyanHighlight ? "cyan" : "gold"}_${baseMat.uuid}_${isHover ? "hov" : "sel"}_${clippingPlanes.length}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }
  const clone = baseMat.clone();
  if (useCyanHighlight) {
    const tint = new THREE.Color(isHover ? "#63dcf7" : "#00c2f0");
    clone.color = baseMat.color.clone().lerp(tint, isHover ? 0.45 : 0.74);
    clone.emissive = new THREE.Color(isHover ? "#00aedc" : "#009fd4");
    clone.emissiveIntensity = isHover ? 0.52 : 1.05;
  } else {
    const tint = new THREE.Color(isHover ? "#ffe07d" : "#ffc233");
    clone.color = baseMat.color.clone().lerp(tint, isHover ? 0.34 : 0.62);
    clone.emissive = new THREE.Color(isHover ? "#ffbd2e" : "#ffb81c");
    clone.emissiveIntensity = isHover ? 0.44 : 0.92;
  }
  clone.roughness = Math.min(clone.roughness, 0.38);
  clone.transparent = false;
  clone.opacity = 1;
  clone.depthWrite = true;
  clone.clippingPlanes = clippingPlanes;
  preserveWorldSpaceDetail(baseMat, clone);
  cache.set(key, clone);
  return clone;
}

export type SpotlightFamily = "default" | "nerve" | "vein";

interface SpotlightGradeSpec {
  color: string;
  emissive: string;
  rim: string;
  emissiveIntensity: number;
  edgeHex: number;
  hiddenEdgeHex: number;
}

/**
 * Perceptually color-graded selection spotlight palette (verified against WCAG
 * luminance contrast and human-anatomy hue occupancy):
 * - Light Mode (#e8ecf0): Radiant Clinical Magenta (#d4006a, 4.41:1) sits in the
 *   empty hue gap of human anatomy (zero clash with red arteries, blue veins,
 *   yellow nerves, ivory bone, or teal UI). Nerves use deep Electric Cobalt-Cyan.
 * - Dark Mode (#141b25): Luminous Electric Cyan (#00e5ff, 11.25:1) achieves peak
 *   photopic conspicuity on dark slate. Veins flip to Solar Amber (#ffaa00, 9.07:1).
 */
const SPOTLIGHT_GRADE: Record<"light" | "dark", Record<SpotlightFamily, SpotlightGradeSpec>> = {
  light: {
    default: {
      color: "#e60073",
      emissive: "#cc0066",
      rim: "#ff5ca8",
      emissiveIntensity: 0.92,
      edgeHex: 0xd4006a,
      hiddenEdgeHex: 0xff2e93,
    },
    nerve: {
      color: "#0078d4",
      emissive: "#005fa8",
      rim: "#38bdf8",
      emissiveIntensity: 0.96,
      edgeHex: 0x0066c0,
      hiddenEdgeHex: 0x00a8f0,
    },
    vein: {
      color: "#d4006a",
      emissive: "#b8005b",
      rim: "#ff5ca8",
      emissiveIntensity: 0.92,
      edgeHex: 0xd4006a,
      hiddenEdgeHex: 0xff2e93,
    },
  },
  dark: {
    default: {
      color: "#00e5ff",
      emissive: "#00c8ff",
      rim: "#99f6ff",
      emissiveIntensity: 1.32,
      edgeHex: 0x00e5ff,
      hiddenEdgeHex: 0x0099cc,
    },
    nerve: {
      color: "#00e5ff",
      emissive: "#00d4ff",
      rim: "#a5f3fc",
      emissiveIntensity: 1.38,
      edgeHex: 0x00e5ff,
      hiddenEdgeHex: 0x00a3cc,
    },
    vein: {
      color: "#ffaa00",
      emissive: "#ff8800",
      rim: "#ffe082",
      emissiveIntensity: 1.28,
      edgeHex: 0xffb300,
      hiddenEdgeHex: 0xd97706,
    },
  },
};

export function getSpotlightGrade(isDark: boolean, family: SpotlightFamily = "default"): SpotlightGradeSpec {
  return SPOTLIGHT_GRADE[isDark ? "dark" : "light"][family];
}

/**
 * Bright, self-luminous color-graded spotlight material for the currently
 * selected organ in Atlas mode (Ctrl+K, tree click, 3D click, links).
 * Paired with barely-visible ghosted surroundings so even tiny 2 mm glands,
 * distal veins, or deep carpal bones are immediately unmistakable on both
 * desktop (with Outline) and mobile/Lite mode (without Outline).
 */
export function getSpotlightHighlightMaterial(
  baseMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  isDark: boolean,
  family: SpotlightFamily,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[]
): THREE.MeshStandardMaterial {
  const key = `spot_${isDark ? "d" : "l"}_${family}_${baseMat.uuid}_${clippingPlanes.length}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }
  const spec = getSpotlightGrade(isDark, family);
  const clone = baseMat.clone();
  const targetColor = new THREE.Color(spec.color);
  clone.color = baseMat.color.clone().lerp(targetColor, 0.84);
  clone.emissive = new THREE.Color(spec.emissive);
  clone.emissiveIntensity = spec.emissiveIntensity;
  clone.roughness = 0.24;
  if (clone instanceof THREE.MeshPhysicalMaterial) {
    clone.clearcoat = 0.65;
    clone.clearcoatRoughness = 0.16;
  }
  clone.transparent = false;
  clone.opacity = 1;
  clone.depthWrite = true;
  clone.clippingPlanes = clippingPlanes;
  applyWorldSpaceAnatomicalDetail(clone, `spot_${isDark ? "d" : "l"}_${family}`, {
    profile: family === "nerve" ? "nerve" : family === "vein" ? "vascular" : "cardiac",
    fiberScale: 190.0,
    detailStrength: 0.08,
    subsurfaceHex: spec.rim,
    subsurfaceStrength: isDark ? 0.55 : 0.32,
    rimPower: 1.75,
  });
  cache.set(key, clone);
  return clone;
}

/**
 * Barely-visible neutral X-ray context silhouette applied to every unselected
 * structure while Atlas auto-spotlight is active. Keeps faint spatial body
 * orientation (slightly firmer on bones) without obscuring even tiny deep parts.
 */
export function getSpotlightGhostMaterial(
  isDark: boolean,
  isBoneContext: boolean,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[]
): THREE.MeshStandardMaterial {
  const key = `spot_ghost_${isDark ? "d" : "l"}_${isBoneContext ? "b" : "o"}_${clippingPlanes.length}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(
      isDark
        ? isBoneContext ? "#7b90a8" : "#5e7288"
        : isBoneContext ? "#4a5c6e" : "#5a6878"
    ),
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: isDark
      ? isBoneContext ? 0.085 : 0.05
      : isBoneContext ? 0.07 : 0.04,
    depthWrite: false,
    side: THREE.FrontSide,
    clippingPlanes,
  });
  cache.set(key, mat);
  return mat;
}

/**
 * Muted cool-slate X-ray ghost material used for surrounding context anatomy in
 * Process Slideshows. Avoids cloning bright ivory bone with high clearcoat, which
 * previously washed out into blinding white fog over light backgrounds.
 */
export function getGhostMaterial(
  isDark: boolean,
  isBoneContext: boolean,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[]
): THREE.MeshStandardMaterial {
  const key = `ghost_${isDark ? "d" : "l"}_${isBoneContext ? "b" : "o"}_${clippingPlanes.length}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isDark ? (isBoneContext ? "#7b90a8" : "#5e7288") : isBoneContext ? "#4a5c6e" : "#607080"),
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: isDark ? (isBoneContext ? 0.16 : 0.1) : isBoneContext ? 0.13 : 0.09,
    depthWrite: false,
    side: THREE.FrontSide,
    clippingPlanes,
  });
  cache.set(key, mat);
  return mat;
}

/**
 * Rich, sculpted Process Slideshow highlight material:
 * Tints the active physiological pathway with the system's saturated accent color
 * and restrained emissive intensity so anatomical rings, fissures, and chambers
 * stay crisply legible with zero blown-out white glare.
 */
export function getProcessHighlightMaterial(
  baseMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  accentHex: string,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[]
): THREE.MeshStandardMaterial {
  const key = `proc_${baseMat.uuid}_${accentHex}_${clippingPlanes.length}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }
  const accent = new THREE.Color(accentHex);
  const clone = baseMat.clone();
  // Darken slightly before tinting so bright tissues never clip to white under ACES
  clone.color = baseMat.color.clone().multiplyScalar(0.72).lerp(accent, 0.58);
  clone.emissive = accent.clone();
  clone.emissiveIntensity = 0.28;
  clone.roughness = Math.max(0.34, Math.min(0.56, clone.roughness));
  clone.transparent = false;
  clone.opacity = 1;
  clone.depthWrite = true;
  clone.clippingPlanes = clippingPlanes;
  preserveWorldSpaceDetail(baseMat, clone);
  cache.set(key, clone);
  return clone;
}

export type StudyVisualRole =
  | "primary"
  | "artery"
  | "vein"
  | "nerve"
  | "valve"
  | "territory"
  | "lesion"
  | "septum"
  | "context";

interface RolePaletteEntry {
  hex: string;
  emissive: string;
  emissiveIntensity: number;
  blend: number;
  darkenBase: number;
}

/**
 * Perceptually tuned palette engineered for human photopic vision in BOTH
 * Light Mode (pale studio gray #eef1f5 -> deep rich sculptural hues, zero chalky washout)
 * and Dark Mode (deep navy-slate #141b25 -> luminous high-chroma hues).
 * Keeps emissive restrained so 3D normal maps, clearcoat specular, and core shadows pop!
 */
const STUDY_ROLE_PALETTE: Record<"light" | "dark", Record<Exclude<StudyVisualRole, "context" | "septum">, RolePaletteEntry>> = {
  light: {
    primary:   { hex: "#0b7a85", emissive: "#064950", emissiveIntensity: 0.16, blend: 0.74, darkenBase: 0.66 },
    artery:    { hex: "#b8182c", emissive: "#7c0d1b", emissiveIntensity: 0.18, blend: 0.78, darkenBase: 0.66 },
    vein:      { hex: "#134ea3", emissive: "#0a2e66", emissiveIntensity: 0.18, blend: 0.78, darkenBase: 0.66 },
    nerve:     { hex: "#9e5a00", emissive: "#693800", emissiveIntensity: 0.18, blend: 0.76, darkenBase: 0.68 },
    valve:     { hex: "#0d7469", emissive: "#074a43", emissiveIntensity: 0.18, blend: 0.76, darkenBase: 0.68 },
    territory: { hex: "#822e7e", emissive: "#531950", emissiveIntensity: 0.16, blend: 0.70, darkenBase: 0.70 },
    lesion:    { hex: "#dc2626", emissive: "#b91c1c", emissiveIntensity: 0.44, blend: 0.88, darkenBase: 0.64 },
  },
  dark: {
    primary:   { hex: "#2dd4bf", emissive: "#0f9486", emissiveIntensity: 0.36, blend: 0.76, darkenBase: 0.82 },
    artery:    { hex: "#fb4760", emissive: "#c8163a", emissiveIntensity: 0.38, blend: 0.78, darkenBase: 0.82 },
    vein:      { hex: "#38bdf8", emissive: "#0273b2", emissiveIntensity: 0.38, blend: 0.78, darkenBase: 0.82 },
    nerve:     { hex: "#fbbf24", emissive: "#b86804", emissiveIntensity: 0.36, blend: 0.76, darkenBase: 0.82 },
    valve:     { hex: "#34d399", emissive: "#0c8f64", emissiveIntensity: 0.38, blend: 0.78, darkenBase: 0.82 },
    territory: { hex: "#c084fc", emissive: "#7c22d4", emissiveIntensity: 0.32, blend: 0.72, darkenBase: 0.80 },
    lesion:    { hex: "#ff3b47", emissive: "#dc2626", emissiveIntensity: 0.58, blend: 0.88, darkenBase: 0.80 },
  },
};

export function getStudyRoleHex(role: StudyVisualRole, isDark: boolean): string {
  if (role === "context") return isDark ? "#c76874" : "#8f3240";
  if (role === "septum") return isDark ? "#e07a5f" : "#a84632";
  return STUDY_ROLE_PALETTE[isDark ? "dark" : "light"][role].hex;
}

/**
 * Attaches a subtle anatomical Fresnel rim opacity shader onto a translucent
 * MeshPhysicalMaterial so the center stays crystal-clear (revealing vessels,
 * valves, and conduction bundles inside) while curved silhouettes and sulci
 * render with rich, lifelike warm burgundy anatomical definition instead of
 * chalky pale gray fog!
 */
function applyAnatomicalFresnelGlass(
  mat: THREE.MeshPhysicalMaterial,
  centerOpacity: number,
  rimOpacity: number,
  rimHex: string
) {
  const rimCol = new THREE.Color(rimHex);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFresnelCenter = { value: centerOpacity };
    shader.uniforms.uFresnelRim = { value: rimOpacity };
    shader.uniforms.uFresnelRimColor = { value: rimCol };
    shader.fragmentShader =
      `uniform float uFresnelCenter;\nuniform float uFresnelRim;\nuniform vec3 uFresnelRimColor;\n` +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float vDotN = abs(dot(normalize(normal), normalize(vViewPosition)));
      float fresnel = pow(1.0 - clamp(vDotN, 0.0, 1.0), 1.75);
      outgoingLight = mix(outgoingLight, uFresnelRimColor, fresnel * 0.58);
      diffuseColor.a = clamp(mix(uFresnelCenter, uFresnelRim, fresnel), 0.08, 0.74);
      #include <opaque_fragment>
      `
    );
  };
  mat.customProgramCacheKey = () => `anat_fresnel_v2_${centerOpacity}_${rimOpacity}_${rimHex}`;
}

/**
 * Tissue-tinted Fresnel anatomical glass for HD Deep Dive outer capsules/shells
 * (e.g. crystal-clear optical cornea/sclera/humors, delicate emerald lymph-node
 * capsule, serosal kidney/liver capsule) so internal sub-structures shine crisply.
 */
export function getTranslucentShellMaterial(
  baseMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  isDark: boolean,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[]
): THREE.MeshPhysicalMaterial {
  const key = `hd_shell_${baseMat.uuid}_${isDark ? "d" : "l"}_${clippingPlanes.length}`;
  const existing = cache.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }

  const baseCol = baseMat.color.clone();
  const tintCol = isDark ? baseCol.clone().lerp(new THREE.Color("#dbeafe"), 0.22) : baseCol.clone().multiplyScalar(0.86);
  const rimCol = isDark ? baseCol.clone().lerp(new THREE.Color("#ffffff"), 0.35) : baseCol.clone().multiplyScalar(0.68);
  const rimHex = `#${rimCol.getHexString()}`;

  const glass = new THREE.MeshPhysicalMaterial({
    color: tintCol,
    emissive: baseCol.clone().multiplyScalar(isDark ? 0.24 : 0.08),
    emissiveIntensity: isDark ? 0.22 : 0.1,
    roughness: 0.22,
    metalness: 0.01,
    clearcoat: 0.82,
    clearcoatRoughness: 0.15,
    sheen: 0.45,
    sheenColor: rimCol,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.FrontSide,
    clippingPlanes,
  });
  applyAnatomicalFresnelGlass(
    glass,
    isDark ? 0.09 : 0.08,
    isDark ? 0.44 : 0.4,
    rimHex
  );
  cache.set(key, glass);
  return glass;
}

/**
 * Returns a theme-adaptive, human-vision-tuned 3D material for a Study Lesson role:
 * - "context": warm rose-burgundy Fresnel anatomical glass shell (clear center so
 *   inner valves/coronaries/veins shine crisply, rich sculpted silhouette edges!).
 * - "septum": translucent warm terracotta-ruby septal glass so the Interventricular
 *   Septum reads clearly WITHOUT blocking the Mitral valve or Bundle of His behind it!
 * - Semantic roles: sculpted, deep PBR tissue colors preserving normal maps & clearcoat.
 */
export function getStudyRoleMaterial(
  baseMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  role: StudyVisualRole,
  isDark: boolean,
  cache: Map<string, THREE.Material>,
  clippingPlanes: THREE.Plane[],
  doubleSide = false
): THREE.MeshStandardMaterial {
  const themeKey = isDark ? "d" : "l";
  const key = `study_${role}_${themeKey}_${role === "context" || role === "septum" ? role : baseMat.uuid}_${clippingPlanes.length}_${doubleSide ? "ds" : "fs"}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) {
    existing.clippingPlanes = clippingPlanes;
    return existing;
  }

  if (role === "context" || role === "septum") {
    const isSeptum = role === "septum";
    const glass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(
        isSeptum
          ? isDark ? "#c96652" : "#963b2d"
          : isDark ? "#b55260" : "#8c2c3a"
      ),
      emissive: new THREE.Color(
        isSeptum
          ? isDark ? "#5e2218" : "#3b130e"
          : isDark ? "#4a1620" : "#2e0d14"
      ),
      emissiveIntensity: isDark ? 0.24 : 0.12,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.78,
      clearcoatRoughness: 0.18,
      sheen: 0.55,
      sheenColor: new THREE.Color(isDark ? "#f0a0ac" : "#c76876"),
      transparent: true,
      opacity: isSeptum ? 0.28 : 0.22,
      depthWrite: false,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes,
    });
    applyAnatomicalFresnelGlass(
      glass,
      isSeptum ? (isDark ? 0.16 : 0.14) : (isDark ? 0.11 : 0.10),
      isSeptum ? (isDark ? 0.54 : 0.52) : (isDark ? 0.46 : 0.44),
      isSeptum ? (isDark ? "#f09a82" : "#78281c") : (isDark ? "#df7282" : "#6e1b28")
    );
    cache.set(key, glass);
    return glass;
  }

  const spec = STUDY_ROLE_PALETTE[isDark ? "dark" : "light"][role];
  const targetColor = new THREE.Color(spec.hex);
  const clone = baseMat.clone();
  clone.color = baseMat.color.clone().multiplyScalar(spec.darkenBase).lerp(targetColor, spec.blend);
  clone.emissive = new THREE.Color(spec.emissive);
  clone.emissiveIntensity = spec.emissiveIntensity;
  clone.roughness = Math.max(0.24, Math.min(0.42, clone.roughness));
  if (clone instanceof THREE.MeshPhysicalMaterial) {
    clone.clearcoat = Math.max(clone.clearcoat ?? 0, 0.45);
    clone.clearcoatRoughness = 0.22;
  }
  clone.transparent = false;
  clone.opacity = 1;
  clone.depthWrite = true;
  clone.side = doubleSide ? THREE.DoubleSide : THREE.FrontSide;
  clone.clippingPlanes = clippingPlanes;
  const roleProfile: TissueDetailProfile =
    role === "artery" || role === "vein"
      ? "vascular"
      : role === "nerve"
        ? "nerve"
        : role === "valve"
          ? "cartilage"
          : "cardiac";
  applyWorldSpaceAnatomicalDetail(clone, `study_${role}_${themeKey}`, {
    profile: roleProfile,
    fiberScale: role === "valve" ? 210.0 : role === "artery" || role === "vein" || role === "nerve" ? 220.0 : 165.0,
    detailStrength: role === "lesion" ? 0.1 : 0.13,
    subsurfaceHex: isDark ? spec.hex : spec.emissive,
    subsurfaceStrength: role === "artery" || role === "vein" || role === "nerve" ? (isDark ? 0.36 : 0.22) : isDark ? 0.28 : 0.16,
    rimPower: role === "artery" || role === "vein" || role === "nerve" ? 1.85 : 2.25,
  });
  cache.set(key, clone);
  return clone;
}
