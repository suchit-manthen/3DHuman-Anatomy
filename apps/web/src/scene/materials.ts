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

function makeCanvasBump(kind: "muscle" | "bone"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return null;
  let ctx: CanvasRenderingContext2D | null = null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  try {
    ctx = c.getContext("2d");
  } catch {
    return null;
  }
  if (!ctx) return null;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 128);
  if (kind === "muscle") {
    for (let x = 0; x < 128; x += 2) {
      const shade = 112 + Math.round(Math.sin(x * 0.5) * 22 + ((x * 37) % 15) - 7);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, 0, 1, 128);
    }
  } else {
    for (let i = 0; i < 800; i++) {
      const x = (i * 53) % 128;
      const y = (i * 97) % 128;
      const v = 116 + ((i * 29) % 26);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === "muscle" ? 4 : 2, 2);
  return tex;
}

export function createMaterialPool(): MaterialPool {
  const muscleBump = makeCanvasBump("muscle");
  const boneBump = makeCanvasBump("bone");

  const pool: Omit<MaterialPool, "dispose"> = {
    bone: new THREE.MeshPhysicalMaterial({
      color: "#e6dbc6",
      roughness: 0.54,
      metalness: 0.01,
      sheen: 0.18,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color("#f7eedc"),
      bumpMap: boneBump,
      bumpScale: 0.0014,
    }),
    tooth: new THREE.MeshPhysicalMaterial({
      color: "#f2eee6",
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    }),
    cartilage: new THREE.MeshPhysicalMaterial({
      color: "#bdd0dc",
      roughness: 0.34,
      metalness: 0.01,
      clearcoat: 0.28,
      sheen: 0.25,
      sheenColor: new THREE.Color("#e6f2fa"),
    }),
    ligament: new THREE.MeshStandardMaterial({
      color: "#dad4c8",
      roughness: 0.58,
      metalness: 0.02,
    }),
    muscle: new THREE.MeshPhysicalMaterial({
      color: "#9f3b40",
      roughness: 0.46,
      metalness: 0.03,
      sheen: 0.42,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color("#e88c8c"),
      clearcoat: 0.16,
      clearcoatRoughness: 0.42,
      bumpMap: muscleBump,
      bumpScale: 0.0025,
    }),
    tendon: new THREE.MeshPhysicalMaterial({
      color: "#dfd5c9",
      roughness: 0.38,
      metalness: 0.02,
      sheen: 0.48,
      sheenColor: new THREE.Color("#f7f1e8"),
    }),
    fascia: new THREE.MeshPhysicalMaterial({
      color: "#ece5dc",
      roughness: 0.48,
      metalness: 0.01,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    bursa: new THREE.MeshPhysicalMaterial({
      color: "#c2d4de",
      roughness: 0.3,
      clearcoat: 0.35,
    }),
    heart: new THREE.MeshPhysicalMaterial({
      color: "#91262d",
      roughness: 0.28,
      metalness: 0.03,
      clearcoat: 0.58,
      clearcoatRoughness: 0.22,
      ior: 1.43,
      sheen: 0.3,
      sheenColor: new THREE.Color("#e07078"),
    }),
    artery: new THREE.MeshPhysicalMaterial({
      color: "#bd2e34",
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
    }),
    vein: new THREE.MeshPhysicalMaterial({
      color: "#2d5894",
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.36,
      clearcoatRoughness: 0.28,
    }),
    brain: new THREE.MeshPhysicalMaterial({
      color: "#d8b3a5",
      roughness: 0.46,
      metalness: 0.01,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      sheen: 0.25,
      sheenColor: new THREE.Color("#f5dfd4"),
    }),
    spinalCord: new THREE.MeshPhysicalMaterial({
      color: "#e0d4b7",
      roughness: 0.46,
      metalness: 0.01,
      sheen: 0.26,
      sheenColor: new THREE.Color("#f6efe2"),
    }),
    meninges: new THREE.MeshStandardMaterial({
      color: "#c8ccd2",
      roughness: 0.56,
    }),
    nerve: new THREE.MeshPhysicalMaterial({
      color: "#c99a26",
      roughness: 0.44,
      metalness: 0.02,
      sheen: 0.28,
      sheenColor: new THREE.Color("#ebd283"),
    }),
    lung: new THREE.MeshPhysicalMaterial({
      color: "#c78b91",
      roughness: 0.62,
      metalness: 0.01,
      sheen: 0.28,
      sheenColor: new THREE.Color("#ecc0c4"),
    }),
    pleura: new THREE.MeshPhysicalMaterial({
      color: "#dde6ee",
      roughness: 0.35,
      metalness: 0.0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    airway: new THREE.MeshPhysicalMaterial({
      color: "#c4d1da",
      roughness: 0.4,
      clearcoat: 0.2,
    }),
    liver: new THREE.MeshPhysicalMaterial({
      color: "#772e28",
      roughness: 0.26,
      clearcoat: 0.62,
      clearcoatRoughness: 0.2,
      ior: 1.43,
    }),
    gallbladder: new THREE.MeshPhysicalMaterial({
      color: "#5f8149",
      roughness: 0.34,
      clearcoat: 0.4,
    }),
    digestive: new THREE.MeshPhysicalMaterial({
      color: "#c6896d",
      roughness: 0.38,
      clearcoat: 0.36,
      clearcoatRoughness: 0.3,
      sheen: 0.22,
    }),
    kidney: new THREE.MeshPhysicalMaterial({
      color: "#853d36",
      roughness: 0.3,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
    }),
    urinary: new THREE.MeshPhysicalMaterial({
      color: "#ca9771",
      roughness: 0.42,
      clearcoat: 0.25,
    }),
    reproductive: new THREE.MeshPhysicalMaterial({
      color: "#ba6a82",
      roughness: 0.38,
      clearcoat: 0.36,
      sheen: 0.25,
    }),
    endocrine: new THREE.MeshPhysicalMaterial({
      color: "#8c5fa8",
      roughness: 0.4,
      clearcoat: 0.3,
    }),
    spleen: new THREE.MeshPhysicalMaterial({
      color: "#6e2a37",
      roughness: 0.3,
      clearcoat: 0.5,
    }),
    lymph: new THREE.MeshPhysicalMaterial({
      color: "#509160",
      roughness: 0.44,
      clearcoat: 0.2,
    }),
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
    if (/atrium|ventricle|myocard|epicard|endocard|pericard|valve|chordae|papillary|septum of heart/.test(hay)) return "heart";
    if (/vein|vena|venous|sinus|venule|saphenous|jugular|azygos|hemiazygos|portal|cava/.test(hay)) return "vein";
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
  cache.set(key, clone);
  return clone;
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
  cache.set(key, clone);
  return clone;
}
