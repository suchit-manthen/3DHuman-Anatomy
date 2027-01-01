import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { fetchAtlasManifest, resolveOrganInfo } from "../data/enrichment";
import { findHdOrganForSelection } from "../data/hdOrgans";
import { SYSTEM_MAP } from "../data/systems";
import { SYSTEM_PROCESSES } from "../data/systemProcesses";
import type { AtlasManifest, SystemSlug } from "../data/types";
import { getPresetCamera, useAnatomyStore } from "../store/useAnatomyStore";
import { loadSystemBundle, type AnatomyMeshRecord, type LoadedSystemGroup } from "./gltfLoader";
import { hdDeepDiveActions, useHdDeepDiveState } from "./hdDeepDiveState";
import { loadHdOrganModel, loadStandaloneLessonModel, type LoadedLessonModel } from "./lessonModelLoader";
import { getConductionPinWorldMap, HeartAnatomicalOverlays } from "./HeartAnatomicalOverlays";
import { computeOnSurfacePinAnchor } from "./surfacePinAnchor";
import {
  createMaterialPool,
  getGhostMaterial,
  getProcessHighlightMaterial,
  getSelectionHighlightMaterial,
  getSpotlightGhostMaterial,
  getSpotlightHighlightMaterial,
  getStudyRoleHex,
  getStudyRoleMaterial,
  getTranslucentShellMaterial,
  preserveWorldSpaceDetail,
  type SpotlightFamily,
} from "./materials";
import {
  DEFAULT_PAN_BOUNDS,
  applyCursorZoomStep,
  applyTouchPinchStep,
  clampOrbitTarget,
  computeCursorZoomAnchor,
  computePinchMetrics,
  createPinchHapticState,
  evaluatePinchHaptic,
  isObjectTreeVisible,
  pinchDistanceRatioToZoomFactor,
  wheelDeltaToZoomFactor,
  type PinchHapticState,
} from "./cameraControls";
import { LeaderLineLabels, type LeaderPin } from "./LeaderLineLabels";
import { OrientationGizmo } from "./OrientationGizmo";
import { PostProcessingEffects } from "./PostProcessingEffects";
import { createFallbackManifestOrgan, evaluateTapGesture, type TapPoint } from "./touchPicking";
import { triggerHaptic } from "../utils/haptics";

const ORBIT_TOUCH_CONFIG = {
  ONE: THREE.TOUCH.ROTATE,
  // Disable OrbitControls' built-in center-dolly TWO-finger gesture so our
  // BVH midpoint-anchored pinch zoom + pan + haptics owns multi-touch cleanly.
  TWO: -1 as unknown as THREE.TOUCH,
};

interface SceneProps {
  onPinsUpdate: (pins: LeaderPin[]) => void;
  onPinClick: (organId: string) => void;
  onSelectRecordById: (fn: (organId: string) => void) => void;
  onInteractingChange: (interacting: boolean) => void;
  lastTapSelectAtRef: React.MutableRefObject<number>;
  multiTouchRef: React.MutableRefObject<boolean>;
  isInteracting: boolean;
  isMobile: boolean;
}

function StudioEnvironment() {
  const { gl, scene, invalidate } = useThree();
  const theme = useAnatomyStore((s) => s.theme);
  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  const studyTopicId = useAnatomyStore((s) => s.studyTopicId);
  const deepDiveOpen = useAnatomyStore((s) => s.deepDiveOpen);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    // Calibrated sculptural studio IBL: crisp wet vascular specular without chalky washout
    scene.environmentIntensity = activeProcessId
      ? theme === "dark" ? 0.40 : 0.34
      : studyTopicId
        ? theme === "dark" ? 0.44 : 0.36
        : deepDiveOpen
          ? theme === "dark" ? 0.64 : 0.62
          : theme === "dark" ? 0.56 : 0.58;
    invalidate();
    return () => {
      scene.environment = null;
      envRT.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, theme, activeProcessId, studyTopicId, deepDiveOpen, invalidate]);

  return null;
}

function RealAnatomyScene({
  onPinsUpdate,
  onPinClick,
  onSelectRecordById,
  onInteractingChange,
  lastTapSelectAtRef,
  multiTouchRef,
  isInteracting,
  isMobile,
}: SceneProps) {
  const { camera, gl, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const clipPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, -1, 0), 2));
  const studyCutawayPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 0, -1), 10));
  const lessonModelCacheRef = useRef<Map<string, LoadedLessonModel>>(new Map());
  const [activeLessonModel, setActiveLessonModel] = useState<LoadedLessonModel | null>(null);
  const hdOrganCacheRef = useRef<Map<string, LoadedLessonModel>>(new Map());
  const [activeHdDeepDiveModel, setActiveHdDeepDiveModel] = useState<LoadedLessonModel | null>(null);
  const lastHdFrameKeyRef = useRef("");
  const lastGoalNonce = useRef(0);
  const lastStepNonce = useRef(0);
  const lastFocusNonce = useRef(0);
  const lastProcessFrameKey = useRef("");
  const lastStudyFrameKey = useRef("");
  const initializedTargetRef = useRef(false);
  const activeGoal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const cursorZoomRef = useRef<{
    anchor: THREE.Vector3;
    hitSurface: boolean;
    remainingFactor: number;
  } | null>(null);
  const labelFrame = useRef(0);
  const activePointersRef = useRef<Set<number>>(new Set());
  const touchPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchSessionRef = useRef<{
    ids: [number, number];
    prevDist: number;
    prevMidX: number;
    prevMidY: number;
    anchor: THREE.Vector3;
    hitSurface: boolean;
    haptic: PinchHapticState;
  } | null>(null);
  const tapStartRef = useRef<(TapPoint & { organId: string | null }) | null>(null);
  const commitTapRef = useRef<(organId: string) => void>(() => {});
  const lastHoverTs = useRef(0);
  const dragTimerRef = useRef<number | null>(null);
  const floatClockRef = useRef(0);

  const [loadedMap, setLoadedMap] = useState<Map<SystemSlug, LoadedSystemGroup>>(() => new Map());
  const loadedRef = useRef<Map<SystemSlug, LoadedSystemGroup>>(new Map());
  const inflightRef = useRef<Set<string>>(new Set());
  const [selectedMeshes, setSelectedMeshes] = useState<THREE.Mesh[]>([]);
  const manifestRef = useRef<AtlasManifest | null>(null);

  const sex = useAnatomyStore((s) => s.sex);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const systemOpacity = useAnatomyStore((s) => s.systemOpacity);
  const hiddenKeys = useAnatomyStore((s) => s.hiddenKeys);
  const isolatedKeys = useAnatomyStore((s) => s.isolatedKeys);
  const ghostOthers = useAnatomyStore((s) => s.ghostOthers);
  const selectedOrganId = useAnatomyStore((s) => s.selectedOrganId);
  const selectedInfo = useAnatomyStore((s) => s.selectedInfo);
  const focusRequestOrganId = useAnatomyStore((s) => s.focusRequestOrganId);
  const hdDeepDiveState = useHdDeepDiveState();
  const hoveredKey = useAnatomyStore((s) => s.hoveredKey);
  const vesselFilter = useAnatomyStore((s) => s.vesselFilter);
  const showInvestingFascia = useAnatomyStore((s) => s.showInvestingFascia);
  const showLabels = useAnatomyStore((s) => s.showLabels);
  const clipAxis = useAnatomyStore((s) => s.clipAxis);
  const clipPosition = useAnatomyStore((s) => s.clipPosition);
  const peelMode = useAnatomyStore((s) => s.peelMode);
  const deepDiveOpen = useAnatomyStore((s) => s.deepDiveOpen);
  const deepDiveSpinning = useAnatomyStore((s) => s.deepDiveSpinning);
  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  const activeProcessStep = useAnatomyStore((s) => s.activeProcessStep);
  const processHighlightIds = useAnatomyStore((s) => s.processHighlightIds);
  const studyTopicId = useAnatomyStore((s) => s.studyTopicId);
  const studyClarity = useAnatomyStore((s) => s.studyClarity);
  const studyModelUrl = useAnatomyStore((s) => s.studyModelUrl);
  const studyOverlayKind = useAnatomyStore((s) => s.studyOverlayKind);
  const studyCutaway = useAnatomyStore((s) => s.studyCutaway);
  const studyCutawayOrganIds = useAnatomyStore((s) => s.studyCutawayOrganIds);
  const studyRoles = useAnatomyStore((s) => s.studyRoles);
  const studyFocusIds = useAnatomyStore((s) => s.studyFocusIds);
  const studyPins = useAnatomyStore((s) => s.studyPins);
  const studyShowPins = useAnatomyStore((s) => s.studyShowPins);
  const studyHideLabels = useAnatomyStore((s) => s.studyHideLabels);
  const studyCameraDir = useAnatomyStore((s) => s.studyCameraDir);
  const studyCameraPadding = useAnatomyStore((s) => s.studyCameraPadding);
  const studyMinDist = useAnatomyStore((s) => s.studyMinDist);
  const studyFrameNonce = useAnatomyStore((s) => s.studyFrameNonce);
  const quizHighlightIds = useAnatomyStore((s) => s.quizHighlightIds);
  const quizCorrectIds = useAnatomyStore((s) => s.quizCorrectIds);
  const quizWrongId = useAnatomyStore((s) => s.quizWrongId);
  const quizAwaitingPin = useAnatomyStore((s) => s.quizAwaitingPin);
  const cameraGoal = useAnatomyStore((s) => s.cameraGoal);
  const cameraStepQueue = useAnatomyStore((s) => s.cameraStepQueue);
  const mobileSheetSnap = useAnatomyStore((s) => s.mobileSheetSnap);
  const theme = useAnatomyStore((s) => s.theme);

  const setManifest = useAnatomyStore((s) => s.setManifest);
  const setSystemLoadProgress = useAnatomyStore((s) => s.setSystemLoadProgress);
  const markSystemLoaded = useAnatomyStore((s) => s.markSystemLoaded);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const setHovered = useAnatomyStore((s) => s.setHovered);
  const hideKey = useAnatomyStore((s) => s.hideKey);
  const setDeepDiveSpinning = useAnatomyStore((s) => s.setDeepDiveSpinning);

  const materials = useMemo(() => createMaterialPool(), []);
  useEffect(() => () => materials.dispose(), [materials]);

  const variantMatCache = useRef<Map<string, THREE.Material>>(new Map());

  // Reset loaded GLB groups cleanly when switching Male <-> Female
  useEffect(() => {
    let cancelled = false;
    loadedRef.current.forEach((entry) => {
      rootGroupRef.current?.remove(entry.group);
      entry.dispose();
    });
    loadedRef.current = new Map();
    inflightRef.current.clear();
    variantMatCache.current.forEach((m) => m.dispose());
    variantMatCache.current.clear();
    setLoadedMap(new Map());
    setSelectedMeshes([]);
    invalidate();

    fetchAtlasManifest(sex)
      .then((m) => {
        if (cancelled) return;
        manifestRef.current = m;
        setManifest(m);
        invalidate();
      })
      .catch((err) => console.error("[CorpusAtlas] Failed to load manifest:", err));

    return () => {
      cancelled = true;
    };
  }, [sex, setManifest, invalidate]);

  // Progressive per-system GLB streaming
  const manifest = useAnatomyStore((s) => s.manifest);
  useEffect(() => {
    if (!manifest || manifest.gender_model !== sex) return;
    let cancelled = false;

    const available = new Set(manifest.systems.map((s) => s.system));
    const toLoad = (Object.keys(visibleSystems) as SystemSlug[]).filter(
      (sys) => visibleSystems[sys] && available.has(sys) && !loadedRef.current.has(sys) && !inflightRef.current.has(`${sex}:${sys}`)
    );

    toLoad.sort((a, b) => (a === "skeletal" ? -1 : b === "skeletal" ? 1 : 0));

    for (const sys of toLoad) {
      const key = `${sex}:${sys}`;
      inflightRef.current.add(key);
      setSystemLoadProgress(sys, 5);
      loadSystemBundle(sex, sys, manifest.organs, materials, (loaded, total) => {
        if (!cancelled) setSystemLoadProgress(sys, Math.min(99, Math.round((loaded / total) * 100)));
      })
        .then((bundle) => {
          if (cancelled || manifestRef.current?.gender_model !== sex) {
            bundle.dispose();
            return;
          }
          loadedRef.current.set(sys, bundle);
          rootGroupRef.current?.add(bundle.group);
          setLoadedMap(new Map(loadedRef.current));
          markSystemLoaded(sys);
          invalidate();
        })
        .catch((err) => {
          console.error(`[CorpusAtlas] Failed loading ${sys}_${sex}.glb:`, err);
          if (!cancelled) setSystemLoadProgress(sys, null);
        })
        .finally(() => {
          inflightRef.current.delete(key);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [manifest, sex, visibleSystems, materials, setSystemLoadProgress, markSystemLoaded, invalidate]);

  // Dedicated standalone High-Resolution Lesson GLB loader & cache (e.g., NIH HRA v1.3 164k-tri Heart)
  useEffect(() => {
    let cancelled = false;
    const cache = lessonModelCacheRef.current;

    if (!studyModelUrl) {
      cache.forEach((m) => {
        m.group.visible = false;
      });
      setActiveLessonModel(null);
      invalidate();
      return;
    }

    const cached = cache.get(studyModelUrl);
    if (cached) {
      cache.forEach((m, url) => {
        m.group.visible = url === studyModelUrl;
      });
      if (!cached.group.parent) rootGroupRef.current?.add(cached.group);
      setActiveLessonModel(cached);
      invalidate();
      return;
    }

    loadStandaloneLessonModel(studyModelUrl, "cardiovascular", materials)
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        cache.set(studyModelUrl, loaded);
        cache.forEach((m, url) => {
          m.group.visible = url === studyModelUrl;
        });
        rootGroupRef.current?.add(loaded.group);
        setActiveLessonModel(loaded);
        invalidate();
      })
      .catch((err) => {
        console.error(`[CorpusAtlas] Failed loading standalone lesson GLB ${studyModelUrl}:`, err);
      });

    return () => {
      cancelled = true;
    };
  }, [studyModelUrl, materials, invalidate]);

  useEffect(() => {
    const cache = lessonModelCacheRef.current;
    const hdCache = hdOrganCacheRef.current;
    return () => {
      cache.forEach((m) => {
        rootGroupRef.current?.remove(m.group);
        m.dispose();
      });
      cache.clear();
      hdCache.forEach((m) => {
        rootGroupRef.current?.remove(m.group);
        m.dispose();
      });
      hdCache.clear();
    };
  }, []);

  // Seamless Deep Dive Studio auto-upgrade to standalone NIH HRA HD multi-part GLB
  const matchedHdOrgan = useMemo(() => {
    if (!deepDiveOpen || studyTopicId || !selectedInfo) return null;
    return (
      findHdOrganForSelection(
        {
          organId: selectedInfo.organId,
          system: selectedInfo.system,
          curatedSlug: selectedInfo.curatedSlug,
          displayName: selectedInfo.displayName,
        },
        sex
      ) ?? null
    );
  }, [deepDiveOpen, studyTopicId, selectedInfo, sex]);

  useEffect(() => {
    if (!deepDiveOpen || studyTopicId) {
      hdDeepDiveActions.reset();
      return;
    }
    hdDeepDiveActions.syncActiveEntry(matchedHdOrgan);
  }, [deepDiveOpen, studyTopicId, matchedHdOrgan]);

  const wantHdDeepDive = Boolean(deepDiveOpen && !studyTopicId && matchedHdOrgan && hdDeepDiveState.renderMode === "hd");

  useEffect(() => {
    let cancelled = false;
    const cache = hdOrganCacheRef.current;

    if (!wantHdDeepDive || !matchedHdOrgan) {
      cache.forEach((m) => {
        m.group.visible = false;
      });
      setActiveHdDeepDiveModel(null);
      if (!wantHdDeepDive) lastHdFrameKeyRef.current = "";
      invalidate();
      return;
    }

    const publishParts = (loaded: LoadedLessonModel) => {
      const parts = Array.from(loaded.records.values())
        .map((rec) => ({
          organId: rec.organId,
          displayName: rec.displayName,
          baseMaterialKey: rec.baseMaterialKey,
          isOuterShell: loaded.outerShellIds.has(rec.organId),
        }))
        .sort((a, b) => {
          if (a.isOuterShell !== b.isOuterShell) return a.isOuterShell ? -1 : 1;
          return a.displayName.localeCompare(b.displayName);
        });
      hdDeepDiveActions.setParts(parts);
    };

    const cached = cache.get(matchedHdOrgan.id);
    if (cached) {
      cache.forEach((m, id) => {
        m.group.visible = id === matchedHdOrgan.id;
      });
      if (!cached.group.parent) rootGroupRef.current?.add(cached.group);
      setActiveHdDeepDiveModel(cached);
      publishParts(cached);
      invalidate();
      return;
    }

    hdDeepDiveActions.setLoading(5, null);
    loadHdOrganModel(matchedHdOrgan, materials, (pct) => {
      if (!cancelled) hdDeepDiveActions.setLoading(pct, null);
    })
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        cache.set(matchedHdOrgan.id, loaded);
        cache.forEach((m, id) => {
          m.group.visible = id === matchedHdOrgan.id;
        });
        rootGroupRef.current?.add(loaded.group);
        setActiveHdDeepDiveModel(loaded);
        publishParts(loaded);
        invalidate();
      })
      .catch((err) => {
        console.error(`[CorpusAtlas] Failed loading HD Deep Dive organ ${matchedHdOrgan.url}:`, err);
        if (!cancelled) {
          hdDeepDiveActions.setLoading(null, "Fell back to Atlas mesh");
          setActiveHdDeepDiveModel(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [wantHdDeepDive, matchedHdOrgan, materials, invalidate]);

  const usingHdDeepDive = Boolean(wantHdDeepDive && activeHdDeepDiveModel);

  const allRecords = useMemo(() => {
    if (activeLessonModel && studyModelUrl) {
      return activeLessonModel.records;
    }
    if (usingHdDeepDive && activeHdDeepDiveModel) {
      return activeHdDeepDiveModel.records;
    }
    const combined = new Map<string, AnatomyMeshRecord>();
    loadedMap.forEach((entry) => {
      entry.records.forEach((rec, id) => combined.set(id, rec));
    });
    return combined;
  }, [loadedMap, activeLessonModel, studyModelUrl, usingHdDeepDive, activeHdDeepDiveModel]);

  // Smooth hero camera framing whenever a standalone HD Deep Dive specimen activates or swaps
  useEffect(() => {
    if (!usingHdDeepDive || !activeHdDeepDiveModel || !matchedHdOrgan) return;
    const frameKey = `${matchedHdOrgan.id}:${isMobile ? "m" : "d"}`;
    if (lastHdFrameKeyRef.current === frameKey) return;
    lastHdFrameKeyRef.current = frameKey;

    const center = new THREE.Vector3();
    const sz = new THREE.Vector3();
    activeHdDeepDiveModel.bounds.getCenter(center);
    activeHdDeepDiveModel.bounds.getSize(sz);
    const radiusFactor = isMobile ? 2.5 : 1.78;
    const vFov = camera instanceof THREE.PerspectiveCamera ? THREE.MathUtils.degToRad(camera.fov) : THREE.MathUtils.degToRad(35);
    const verticalFit = isMobile ? (sz.y / (2 * Math.tan(vFov / 2))) * 2.6 : 0;
    const dist = Math.max(0.24, Math.min(isMobile ? 2.4 : 1.55, Math.max(sz.length() * radiusFactor, verticalFit)));

    activeGoal.current = {
      pos: center.clone().add(new THREE.Vector3(dist * 0.32, dist * 0.14, dist)),
      target: center,
    };
    cursorZoomRef.current = null;
    invalidate();
  }, [usingHdDeepDive, activeHdDeepDiveModel, matchedHdOrgan, isMobile, camera, invalidate]);

  // Re-frame Atlas organ cleanly if user switches Deep Dive toggle from HD back to Atlas mesh
  useEffect(() => {
    if (!deepDiveOpen || studyTopicId || usingHdDeepDive || !selectedOrganId) return;
    if (hdDeepDiveState.renderMode !== "atlas") return;
    const rec = allRecords.get(selectedOrganId);
    if (!rec) return;
    const sz = new THREE.Vector3();
    rec.bbox.getSize(sz);
    const dist = Math.max(0.24, Math.min(1.85, sz.length() * (isMobile ? 2.5 : 1.85)));
    activeGoal.current = {
      pos: rec.centroid.clone().add(new THREE.Vector3(dist * 0.34, dist * 0.14, dist)),
      target: rec.centroid.clone(),
    };
    cursorZoomRef.current = null;
    invalidate();
  }, [deepDiveOpen, studyTopicId, usingHdDeepDive, hdDeepDiveState.renderMode, selectedOrganId, allRecords, isMobile, invalidate]);

  useEffect(() => {
    onSelectRecordById((organId: string) => {
      const rec = allRecords.get(organId);
      const m = manifestRef.current;
      if (rec && m && rec.manifestOrgan) {
        selectOrgan(organId, resolveOrganInfo(rec.manifestOrgan, m, rec.meshExtras), true);
      }
    });
  }, [allRecords, onSelectRecordById, selectOrgan]);

  // Fly camera cleanly to focused organ (Search, Tree, Deep Dive) — Processes mode uses union-bbox framing below
  useEffect(() => {
    if (activeProcessId) return;
    if (!focusRequestOrganId || focusRequestOrganId.nonce === lastFocusNonce.current) return;
    const rec = allRecords.get(focusRequestOrganId.organId);
    if (!rec) return;
    lastFocusNonce.current = focusRequestOrganId.nonce;
    const m = manifestRef.current;
    if (m && rec.manifestOrgan) {
      selectOrgan(rec.organId, resolveOrganInfo(rec.manifestOrgan, m, rec.meshExtras), !deepDiveOpen);
    }
    const sz = new THREE.Vector3();
    rec.bbox.getSize(sz);
    const radiusFactor = deepDiveOpen ? (isMobile ? 2.6 : 1.85) : 2.15;
    const vFov = camera instanceof THREE.PerspectiveCamera ? THREE.MathUtils.degToRad(camera.fov) : THREE.MathUtils.degToRad(35);
    // On mobile Deep Dive, the bottom study sheet covers ~52% height, so fit tall vertical bones (like femur) inside the upper 45% window
    const verticalFit = deepDiveOpen && isMobile ? (sz.y / (2 * Math.tan(vFov / 2))) * 2.85 : 0;
    const dist = Math.max(
      0.26,
      Math.min(deepDiveOpen && isMobile ? 3.2 : 1.85, Math.max(sz.length() * radiusFactor, verticalFit))
    );
    activeGoal.current = {
      pos: rec.centroid.clone().add(new THREE.Vector3(dist * 0.34, dist * 0.14, dist)),
      target: rec.centroid.clone(),
    };
    cursorZoomRef.current = null;
    invalidate();
  }, [focusRequestOrganId, allRecords, selectOrgan, deepDiveOpen, activeProcessId, invalidate]);

  // Process Slideshow framing: frames the UNION bounding box of ALL highlighted organs on the slide,
  // with generous context distance and custom textbook viewing direction (posterior for spine/sciatic, etc.).
  useEffect(() => {
    if (!activeProcessId) {
      lastProcessFrameKey.current = "";
      return;
    }
    const deck = SYSTEM_PROCESSES.find((d) => d.id === activeProcessId);
    const slide = deck?.slides[Math.min(activeProcessStep, (deck?.slides.length ?? 1) - 1)];
    if (!deck || !slide) return;

    const matched: AnatomyMeshRecord[] = [];
    for (const id of processHighlightIds) {
      const rec = allRecords.get(id);
      if (rec) matched.push(rec);
    }
    if (matched.length === 0) return;

    const frameKey = `${sex}:${activeProcessId}:${activeProcessStep}:${matched.length}`;
    if (frameKey === lastProcessFrameKey.current) return;
    lastProcessFrameKey.current = frameKey;

    const focusRec = (focusRequestOrganId && allRecords.get(focusRequestOrganId.organId)) || matched[0];
    const m = manifestRef.current;
    if (m && focusRec.manifestOrgan) {
      selectOrgan(focusRec.organId, resolveOrganInfo(focusRec.manifestOrgan, m, focusRec.meshExtras), false);
    }

    const unionBox = new THREE.Box3();
    for (const rec of matched) unionBox.union(rec.bbox);
    const center = new THREE.Vector3();
    const sz = new THREE.Vector3();
    unionBox.getCenter(center);
    unionBox.getSize(sz);

    const padding = slide.cameraPadding ?? 3.5;
    const minDist = slide.minCameraDist ?? 0.72;
    const dist = Math.max(minDist, Math.min(2.75, sz.length() * padding));
    const dir = new THREE.Vector3(...(slide.cameraDir ?? [0.3, 0.13, 0.94])).normalize();

    cursorZoomRef.current = null;
    activeGoal.current = {
      pos: center.clone().addScaledVector(dir, dist),
      target: center,
    };
    invalidate();
  }, [activeProcessId, activeProcessStep, processHighlightIds, allRecords, sex, focusRequestOrganId, selectOrgan, invalidate]);

  // Focused MBBS Study framing: frames the UNION bounding box of studyFocusIds from the ideal anatomical direction
  useEffect(() => {
    if (!studyTopicId) {
      lastStudyFrameKey.current = "";
      return;
    }
    const targetIds = studyFocusIds.length > 0 ? studyFocusIds : Object.keys(studyRoles);
    const matched: AnatomyMeshRecord[] = [];
    for (const id of targetIds) {
      const rec = allRecords.get(id);
      if (rec) matched.push(rec);
    }
    if (matched.length === 0) return;

    const frameKey = `${sex}:${studyTopicId}:${studyFrameNonce}:${matched.length}`;
    if (frameKey === lastStudyFrameKey.current) return;
    lastStudyFrameKey.current = frameKey;

    const unionBox = new THREE.Box3();
    for (const rec of matched) unionBox.union(rec.bbox);
    const center = new THREE.Vector3();
    const sz = new THREE.Vector3();
    unionBox.getCenter(center);
    unionBox.getSize(sz);

    const padding = studyCameraPadding ?? 2.3;
    const minDist = studyMinDist ?? 0.36;
    const dist = Math.max(minDist, Math.min(2.4, sz.length() * (isMobile ? padding * 1.2 : padding)));
    const dir = new THREE.Vector3(...(studyCameraDir ?? [0.24, 0.1, 0.96])).normalize();
    cursorZoomRef.current = null;
    activeGoal.current = {
      pos: center.clone().addScaledVector(dir, dist),
      target: center,
    };
    invalidate();
  }, [
    studyTopicId,
    studyFocusIds,
    studyRoles,
    studyCameraDir,
    studyCameraPadding,
    studyMinDist,
    studyFrameNonce,
    allRecords,
    sex,
    isMobile,
    invalidate,
  ]);

  // Initialize OrbitControls target ONCE on mount (never via dynamic React prop, which
  // previously snapped the camera target back to the pelvis on every re-render!)
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl || initializedTargetRef.current) return;
    initializedTargetRef.current = true;
    const initialCam = getPresetCamera(useAnatomyStore.getState().sex, "reset");
    camera.position.set(...initialCam.pos);
    ctrl.target.set(...initialCam.target);
    ctrl.update();
    invalidate();
  }, [camera, invalidate]);

  // Cursor-anchored wheel & trackpad zoom (BOTH zoom IN and zoom OUT lock onto exact 3D point under cursor!)
  useEffect(() => {
    const dom = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const onWheel = (event: WheelEvent) => {
      const ctrl = controlsRef.current;
      if (!ctrl) return;
      event.preventDefault();
      event.stopImmediatePropagation();

      const factor = wheelDeltaToZoomFactor(event.deltaY, event.deltaMode, event.ctrlKey);
      if (Math.abs(factor - 1) < 1e-5) return;

      // Cancel any running fly-to or Deep-Dive auto-spin so manual scroll wins instantly
      activeGoal.current = null;
      if (useAnatomyStore.getState().deepDiveOpen && useAnatomyStore.getState().deepDiveSpinning) {
        useAnatomyStore.getState().setDeepDiveSpinning(false);
      }

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );

      const targets = rootGroupRef.current ? [rootGroupRef.current] : [];
      const anchorResult = computeCursorZoomAnchor(ndc, camera, targets, ctrl.target, raycaster);

      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const minDistance = 0.055;
      const maxDistance = 5.4;

      if (reducedMotion) {
        applyCursorZoomStep(camera, ctrl.target, anchorResult.point, factor, {
          minDistance,
          maxDistance,
          minSurfaceDistance: 0.028,
          hitSurface: anchorResult.hitMesh,
          targetBounds: DEFAULT_PAN_BOUNDS,
        });
        ctrl.update();
        cursorZoomRef.current = null;
      } else {
        const prev = cursorZoomRef.current;
        if (prev && prev.anchor.distanceTo(anchorResult.point) < 0.03) {
          // Same bone/point under cursor — accumulate smoothly in log space
          prev.remainingFactor = Math.max(0.18, Math.min(4.5, prev.remainingFactor * factor));
          prev.hitSurface = prev.hitSurface || anchorResult.hitMesh;
        } else {
          // User moved cursor onto a different region (e.g. from pelvis to skull) — lock onto new point immediately
          cursorZoomRef.current = {
            anchor: anchorResult.point,
            hitSurface: anchorResult.hitMesh,
            remainingFactor: factor,
          };
        }
      }
      invalidate();
    };

    const onPointerDownDom = (ev: PointerEvent) => {
      cursorZoomRef.current = null;
      activePointersRef.current.add(ev.pointerId);
      if (activePointersRef.current.size > 1) {
        multiTouchRef.current = true;
      }

      if (ev.pointerType === "touch") {
        touchPointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        const ctrl = controlsRef.current;
        if (touchPointersRef.current.size === 2 && !pinchSessionRef.current && ctrl) {
          const entries = Array.from(touchPointersRef.current.entries());
          const [id1, p1] = entries[0];
          const [id2, p2] = entries[1];
          const metrics = computePinchMetrics(p1, p2);
          const rect = dom.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            ndc.set(
              ((metrics.midX - rect.left) / rect.width) * 2 - 1,
              -((metrics.midY - rect.top) / rect.height) * 2 + 1
            );
            const targets = rootGroupRef.current ? [rootGroupRef.current] : [];
            const anchorResult = computeCursorZoomAnchor(ndc, camera, targets, ctrl.target, raycaster);

            // Cancel any running fly-to or Deep-Dive auto-spin so finger pinch wins immediately
            activeGoal.current = null;
            cursorZoomRef.current = null;
            tapStartRef.current = null;
            if (useAnatomyStore.getState().deepDiveOpen && useAnatomyStore.getState().deepDiveSpinning) {
              useAnatomyStore.getState().setDeepDiveSpinning(false);
            }

            // Flush any residual 1-finger OrbitControls damping inertia before locking pinch anchor
            const prevDamping = ctrl.enableDamping;
            ctrl.enableDamping = false;
            ctrl.update();
            ctrl.enableDamping = prevDamping;

            if (dragTimerRef.current) window.clearTimeout(dragTimerRef.current);
            onInteractingChange(true);
            setHovered(null, null, null);

            pinchSessionRef.current = {
              ids: [id1, id2],
              prevDist: metrics.distance,
              prevMidX: metrics.midX,
              prevMidY: metrics.midY,
              anchor: anchorResult.point,
              hitSurface: anchorResult.hitMesh,
              haptic: createPinchHapticState(),
            };
            triggerHaptic("zoomTick");
            invalidate();
          }
        }
      }
    };

    const onPointerMoveDoc = (ev: PointerEvent) => {
      if (ev.pointerType !== "touch" || !touchPointersRef.current.has(ev.pointerId)) return;
      touchPointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

      const session = pinchSessionRef.current;
      const ctrl = controlsRef.current;
      if (!session || !ctrl) return;

      const p1 = touchPointersRef.current.get(session.ids[0]);
      const p2 = touchPointersRef.current.get(session.ids[1]);
      if (!p1 || !p2) return;

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const metrics = computePinchMetrics(p1, p2);
      if (session.prevDist < 8) {
        session.prevDist = metrics.distance;
        session.prevMidX = metrics.midX;
        session.prevMidY = metrics.midY;
        return;
      }

      const rawFactor = pinchDistanceRatioToZoomFactor(session.prevDist, metrics.distance);
      const dxPx = metrics.midX - session.prevMidX;
      const dyPx = metrics.midY - session.prevMidY;

      const step = applyTouchPinchStep(
        camera,
        ctrl.target,
        session.anchor,
        rawFactor,
        dxPx,
        dyPx,
        rect.height,
        {
          minDistance: 0.055,
          maxDistance: 5.4,
          minSurfaceDistance: 0.028,
          hitSurface: session.hitSurface,
          targetBounds: DEFAULT_PAN_BOUNDS,
        }
      );

      ctrl.update();

      const hapticKind = evaluatePinchHaptic(
        session.haptic,
        step.appliedFactor,
        step.hitMinLimit,
        step.hitMaxLimit,
        performance.now()
      );
      if (hapticKind) {
        triggerHaptic(hapticKind);
      }

      session.prevDist = metrics.distance;
      session.prevMidX = metrics.midX;
      session.prevMidY = metrics.midY;
      invalidate();
    };

    const onPointerUpOrCancelDoc = (ev: PointerEvent) => {
      if (!activePointersRef.current.has(ev.pointerId) && !touchPointersRef.current.has(ev.pointerId)) {
        return;
      }
      activePointersRef.current.delete(ev.pointerId);
      touchPointersRef.current.delete(ev.pointerId);

      const session = pinchSessionRef.current;
      if (
        session &&
        (ev.pointerId === session.ids[0] || ev.pointerId === session.ids[1] || touchPointersRef.current.size < 2)
      ) {
        pinchSessionRef.current = null;
        if (dragTimerRef.current) window.clearTimeout(dragTimerRef.current);
        dragTimerRef.current = window.setTimeout(() => {
          onInteractingChange(false);
          invalidate();
        }, 180);
      }

      const isCancel = ev.type === "pointercancel";
      if (isCancel) {
        tapStartRef.current = null;
      } else {
        // Fallback if a finger tapped a thin nerve/vessel/muscle edge on pointerdown and
        // rolled <= 18px onto empty canvas before lifting (where <group onPointerUp> won't fire).
        const snapshot = {
          x: ev.clientX,
          y: ev.clientY,
          ts: performance.now(),
          pointerId: ev.pointerId,
          pointerType: ev.pointerType || "touch",
          button: ev.button,
        };
        queueMicrotask(() => {
          const start = tapStartRef.current;
          if (!start?.organId || start.pointerId !== snapshot.pointerId) return;
          if (!evaluateTapGesture(start, snapshot, multiTouchRef.current)) {
            tapStartRef.current = null;
            return;
          }
          tapStartRef.current = null;
          lastTapSelectAtRef.current = performance.now();
          commitTapRef.current(start.organId);
        });
      }
      if (activePointersRef.current.size === 0) {
        // Keep multiTouchRef briefly through this tick so trailing pointerup/miss ignores pinch release
        window.setTimeout(() => {
          if (activePointersRef.current.size === 0) multiTouchRef.current = false;
        }, 60);
      }
    };

    const onSafariGesture = (ev: Event) => {
      ev.preventDefault();
    };

    const onDoubleClickDom = (event: MouseEvent) => {
      if (event.button !== 0) return;
      const state = useAnatomyStore.getState();
      if (state.deepDiveOpen || state.quizAwaitingPin || state.peelMode || state.studyHideLabels) return;
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      const targets = rootGroupRef.current ? [rootGroupRef.current] : [];
      const check = computeCursorZoomAnchor(ndc, camera, targets, controlsRef.current?.target ?? new THREE.Vector3(), raycaster);
      if (!check.hitMesh) {
        // Double-clicking empty canvas background smoothly re-frames full body (industry-standard convention)
        const cam = getPresetCamera(state.sex, "reset");
        cursorZoomRef.current = null;
        activeGoal.current = {
          pos: new THREE.Vector3(...cam.pos),
          target: new THREE.Vector3(...cam.target),
        };
        invalidate();
      }
    };

    const doc = dom.ownerDocument;
    dom.addEventListener("wheel", onWheel, { passive: false, capture: true });
    dom.addEventListener("pointerdown", onPointerDownDom, { passive: true });
    doc.addEventListener("pointermove", onPointerMoveDoc, { passive: true });
    doc.addEventListener("pointerup", onPointerUpOrCancelDoc, { passive: true });
    doc.addEventListener("pointercancel", onPointerUpOrCancelDoc, { passive: true });
    dom.addEventListener("gesturestart", onSafariGesture, { passive: false });
    dom.addEventListener("gesturechange", onSafariGesture, { passive: false });
    dom.addEventListener("dblclick", onDoubleClickDom);
    return () => {
      dom.removeEventListener("wheel", onWheel, { capture: true });
      dom.removeEventListener("pointerdown", onPointerDownDom);
      doc.removeEventListener("pointermove", onPointerMoveDoc);
      doc.removeEventListener("pointerup", onPointerUpOrCancelDoc);
      doc.removeEventListener("pointercancel", onPointerUpOrCancelDoc);
      dom.removeEventListener("gesturestart", onSafariGesture);
      dom.removeEventListener("gesturechange", onSafariGesture);
      dom.removeEventListener("dblclick", onDoubleClickDom);
      touchPointersRef.current.clear();
      pinchSessionRef.current = null;
    };
  }, [gl, camera, invalidate, multiTouchRef, onInteractingChange, setHovered]);

  // Camera View Offset: Right-Half Deep Dive, Upper-Stage Process Slideshow, OR Mobile Bottom Sheet
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      if (deepDiveOpen) {
        if (isMobile) {
          camera.setViewOffset(size.width, size.height, 0, size.height * 0.26, size.width, size.height);
        } else {
          camera.setViewOffset(size.width, size.height, -size.width * 0.23, 0, size.width, size.height);
        }
      } else if (activeProcessId) {
        // Lift the framed organ cleanly ABOVE the bottom slideshow card!
        camera.setViewOffset(size.width, size.height, 0, Math.round(size.height * (isMobile ? 0.2 : 0.14)), size.width, size.height);
      } else if (isMobile && mobileSheetSnap === "peek") {
        camera.setViewOffset(size.width, size.height, 0, size.height * 0.16, size.width, size.height);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      invalidate();
    }
    if (!deepDiveOpen && rootGroupRef.current) {
      rootGroupRef.current.position.y = 0;
    }
  }, [deepDiveOpen, activeProcessId, isMobile, mobileSheetSnap, camera, size.width, size.height, invalidate]);

  // Cross-section clipping planes + selective Study Chamber Cutaway plane
  useEffect(() => {
    const cutawayActive = Boolean(studyTopicId && studyCutaway > 0.01 && studyCutawayOrganIds.length > 0);
    gl.localClippingEnabled = clipAxis !== "none" || cutawayActive;

    if (cutawayActive) {
      const box = new THREE.Box3();
      for (const id of studyCutawayOrganIds) {
        const rec = allRecords.get(id);
        if (rec) box.union(rec.bbox);
      }
      if (!box.isEmpty()) {
        // Slice smoothly from anterior (+Z) myocardial wall toward posterior (-Z), keeping inner valves & septum intact!
        const cutZ = THREE.MathUtils.lerp(box.max.z + 0.002, box.min.z + (box.max.z - box.min.z) * 0.24, studyCutaway);
        studyCutawayPlaneRef.current.set(new THREE.Vector3(0, 0, -1), cutZ);
      }
    }

    const plane = clipPlaneRef.current;
    const yMin = 0.01;
    const ySpan = sex === "female" ? 1.64 : 1.72;
    if (clipAxis === "axial") {
      plane.set(new THREE.Vector3(0, -1, 0), yMin + clipPosition * ySpan);
    } else if (clipAxis === "sagittal") {
      plane.set(new THREE.Vector3(-1, 0, 0), -0.36 + clipPosition * 0.72);
    } else if (clipAxis === "coronal") {
      plane.set(new THREE.Vector3(0, 0, -1), -0.22 + clipPosition * 0.44);
    }
    const planes = clipAxis !== "none" ? [plane] : [];
    Object.values(materials).forEach((m) => {
      if (m instanceof THREE.Material) {
        m.clippingPlanes = planes;
        m.needsUpdate = true;
      }
    });
    variantMatCache.current.forEach((m) => {
      if (!m.clippingPlanes?.includes(studyCutawayPlaneRef.current)) {
        m.clippingPlanes = planes;
        m.needsUpdate = true;
      }
    });
    invalidate();
  }, [clipAxis, clipPosition, studyTopicId, studyCutaway, studyCutawayOrganIds, allRecords, gl, materials, sex, invalidate]);

  // Sync visibility, high-visibility Amber-Gold selection, ghosting, process & quiz highlights
  useEffect(() => {
    const hiddenSet = new Set(hiddenKeys);
    const isoSet = new Set(isolatedKeys);
    const hasIso = isoSet.size > 0;
    const procSet = new Set(processHighlightIds);
    const inStudyMode = Boolean(studyTopicId);
    const qTargetSet = new Set(quizHighlightIds);
    const qCorrectSet = new Set(quizCorrectIds);
    const activePlanes = clipAxis !== "none" ? [clipPlaneRef.current] : [];

    const getAlphaMat = (baseKey: AnatomyMeshRecord["baseMaterialKey"], alpha: number, useHash: boolean): THREE.Material => {
      const id = `alpha_${baseKey}_${alpha.toFixed(2)}_${useHash ? "h" : "b"}_${activePlanes.length}`;
      const existing = variantMatCache.current.get(id);
      if (existing) {
        existing.clippingPlanes = activePlanes;
        return existing;
      }
      const base = materials[baseKey] as THREE.MeshStandardMaterial;
      const clone = base.clone();
      clone.opacity = alpha;
      if (useHash) {
        clone.transparent = false;
        clone.alphaHash = true;
        clone.depthWrite = true;
      } else {
        clone.transparent = true;
        clone.depthWrite = false;
      }
      clone.clippingPlanes = activePlanes;
      preserveWorldSpaceDetail(base, clone);
      variantMatCache.current.set(id, clone);
      return clone;
    };

    const nextOutlineMeshes: THREE.Mesh[] = [];
    const activeProcessDeck = activeProcessId ? SYSTEM_PROCESSES.find((d) => d.id === activeProcessId) : null;
    const isDark = theme === "dark";
    const cutawayActive = inStudyMode && studyCutaway > 0.01 && studyCutawayOrganIds.length > 0;
    const cutawaySet = cutawayActive ? new Set(studyCutawayOrganIds) : null;
    const usingStandaloneModel = Boolean(inStudyMode && studyModelUrl && activeLessonModel);
    const hideAtlasSystems = usingStandaloneModel || usingHdDeepDive;

    // Apply rich multi-part visibility, translucent outer capsule glass & interactive sub-part highlight in Deep Dive HD mode
    if (usingHdDeepDive && activeHdDeepDiveModel) {
      activeHdDeepDiveModel.group.visible = true;
      const hiddenHdSet = new Set(hdDeepDiveState.hiddenPartIds);
      const focusedPart = hdDeepDiveState.focusedPartId;

      activeHdDeepDiveModel.records.forEach((rec) => {
        const baseMat = materials[rec.baseMaterialKey];
        const visible = !hiddenHdSet.has(rec.organId);
        const isShell = activeHdDeepDiveModel.outerShellIds.has(rec.organId);
        const isFocused = focusedPart === rec.organId;
        const isHover = !isFocused && hoveredKey === rec.organId;

        for (const mesh of rec.meshes) {
          mesh.visible = visible;
          if (!visible) continue;
          if (isFocused) {
            mesh.material = getSelectionHighlightMaterial(
              baseMat,
              variantMatCache.current,
              activePlanes,
              false,
              rec.system === "nervous"
            );
            nextOutlineMeshes.push(mesh);
          } else if (isHover) {
            mesh.material = getSelectionHighlightMaterial(
              baseMat,
              variantMatCache.current,
              activePlanes,
              true,
              rec.system === "nervous"
            );
          } else if (isShell && hdDeepDiveState.translucentShells) {
            mesh.material = getTranslucentShellMaterial(baseMat, isDark, variantMatCache.current, activePlanes);
          } else {
            mesh.material = baseMat;
          }
        }
      });
    }

    // Apply semantic human-vision materials + selective cutaway to the standalone HD Lesson GLB when active
    if (usingStandaloneModel && activeLessonModel) {
      activeLessonModel.group.visible = true;
      activeLessonModel.records.forEach((rec) => {
        const baseMat = materials[rec.baseMaterialKey];
        const studyRole = studyRoles[rec.organId];
        const visible = Boolean(studyRole);
        const isCutWall = Boolean(cutawaySet?.has(rec.organId));
        const meshPlanes = isCutWall ? [studyCutawayPlaneRef.current] : activePlanes;
        const isHover = !deepDiveOpen && !studyHideLabels && rec.organId === hoveredKey && studyRole !== "context";

        for (const mesh of rec.meshes) {
          mesh.visible = visible;
          if (!visible) continue;
          if (studyRole === "context" || studyRole === "septum") {
            mesh.material = getStudyRoleMaterial(baseMat, studyRole, isDark, variantMatCache.current, meshPlanes, isCutWall);
          } else if (studyRole) {
            if (studyClarity === "natural" && !isCutWall) {
              mesh.material = isHover
                ? getSelectionHighlightMaterial(baseMat, variantMatCache.current, meshPlanes, true, false)
                : baseMat;
            } else {
              mesh.material = getStudyRoleMaterial(baseMat, studyRole, isDark, variantMatCache.current, meshPlanes, isCutWall);
            }
            nextOutlineMeshes.push(mesh);
          }
        }
      });
    }

    loadedMap.forEach((entry, sys) => {
      // Hide full-body system groups cleanly while inspecting a standalone HD lesson or Deep Dive HD GLB
      const sysVisible = hideAtlasSystems ? false : Boolean(visibleSystems[sys]);
      entry.group.visible = sysVisible;
      if (!sysVisible) return;

      const sysAlpha = systemOpacity[sys] ?? 1;

      entry.records.forEach((rec) => {
        const baseMat = materials[rec.baseMaterialKey];
        const isBoneContext = sys === "skeletal" || sys === "articular";

        // Dedicated human-vision Study Mode visibility pipeline:
        // Zero distant clutter, theme-adaptive semantic roles, translucent anatomical glass context, optional X-Ray skeleton.
        if (inStudyMode) {
          const studyRole = studyRoles[rec.organId];
          const isXrayBone = studyClarity === "xray" && sys === "skeletal";
          const visible = Boolean(studyRole) || isXrayBone;
          const isCutWall = Boolean(cutawaySet?.has(rec.organId));
          const meshPlanes = isCutWall ? [studyCutawayPlaneRef.current] : activePlanes;
          const isHover = !deepDiveOpen && !studyHideLabels && rec.organId === hoveredKey && studyRole !== "context";

          for (const mesh of rec.meshes) {
            mesh.visible = visible;
            if (!visible) continue;
            if (studyRole === "context" || studyRole === "septum") {
              mesh.material = getStudyRoleMaterial(baseMat, studyRole, isDark, variantMatCache.current, meshPlanes, isCutWall);
            } else if (studyRole) {
              if (studyClarity === "natural" && !isCutWall) {
                mesh.material = isHover
                  ? getSelectionHighlightMaterial(baseMat, variantMatCache.current, meshPlanes, true, sys === "nervous")
                  : baseMat;
              } else {
                mesh.material = getStudyRoleMaterial(baseMat, studyRole, isDark, variantMatCache.current, meshPlanes, isCutWall);
              }
              nextOutlineMeshes.push(mesh);
            } else if (isXrayBone) {
              mesh.material = getGhostMaterial(isDark, true, variantMatCache.current, activePlanes);
            }
          }
          return;
        }

        let visible = true;
        if (sys === "cardiovascular" && vesselFilter !== "all" && !activeProcessId) {
          visible = rec.vesselKind === "heart" || rec.vesselKind === vesselFilter;
        }
        if (
          rec.baseMaterialKey === "fascia" &&
          !showInvestingFascia &&
          rec.organId !== selectedOrganId &&
          !isoSet.has(rec.organId) &&
          !procSet.has(rec.organId)
        ) {
          visible = false;
        }
        if (hiddenSet.has(rec.organId)) visible = false;
        if (hasIso && !ghostOthers && !isoSet.has(rec.organId)) visible = false;

        const isSelected = rec.organId === selectedOrganId;
        const isProcessHighlighted = procSet.has(rec.organId);
        const isCorrect = qCorrectSet.has(rec.organId);
        const isWrong = rec.organId === quizWrongId;
        const isTarget = qTargetSet.has(rec.organId);
        const isHover = !quizAwaitingPin && !deepDiveOpen && !activeProcessId && rec.organId === hoveredKey && !isSelected;

        // Auto-Spotlight: whenever any organ is selected in Atlas mode (Ctrl+K, tree, 3D click, link),
        // dim every other structure to a barely-visible X-ray silhouette and spotlight the selection
        // with a bright, theme-graded complementary hue so even tiny parts pop instantly!
        const autoSpotlightActive =
          Boolean(selectedOrganId) &&
          !deepDiveOpen &&
          !activeProcessId &&
          !inStudyMode &&
          !quizAwaitingPin &&
          qTargetSet.size === 0 &&
          qCorrectSet.size === 0 &&
          !quizWrongId;

        const ghosted = hasIso && ghostOthers && !isoSet.has(rec.organId) && !isProcessHighlighted;
        const spotlightGhosted = autoSpotlightActive && !isSelected;
        const finalAlpha = ghosted ? 0.12 : sysAlpha;
        const spotFamily: SpotlightFamily =
          sys === "nervous" ? "nerve" : rec.baseMaterialKey === "vein" ? "vein" : "default";

        for (const mesh of rec.meshes) {
          mesh.visible = visible;
          if (!visible) continue;
          if (isCorrect) {
            mesh.material = materials.quizCorrect;
          } else if (isWrong) {
            mesh.material = materials.quizWrong;
          } else if (isTarget) {
            mesh.material = materials.quizTarget;
            nextOutlineMeshes.push(mesh);
          } else if (isProcessHighlighted && activeProcessDeck) {
            // Rich sculpted system-accented highlight (no white blowout!)
            mesh.material = getProcessHighlightMaterial(baseMat, activeProcessDeck.accentHex, variantMatCache.current, activePlanes);
            nextOutlineMeshes.push(mesh);
          } else if (isSelected && !deepDiveOpen && !activeProcessId) {
            mesh.material = autoSpotlightActive
              ? getSpotlightHighlightMaterial(baseMat, isDark, spotFamily, variantMatCache.current, activePlanes)
              : getSelectionHighlightMaterial(baseMat, variantMatCache.current, activePlanes, false, sys === "nervous");
            nextOutlineMeshes.push(mesh);
          } else if (isSelected && deepDiveOpen) {
            mesh.material = baseMat;
            nextOutlineMeshes.push(mesh);
          } else if (isHover) {
            mesh.material = getSelectionHighlightMaterial(baseMat, variantMatCache.current, activePlanes, true, sys === "nervous");
          } else if (spotlightGhosted) {
            // Barely-visible neutral silhouette so tiny/deep selected parts stand out unmistakably
            mesh.material = getSpotlightGhostMaterial(isDark, isBoneContext, variantMatCache.current, activePlanes);
          } else if (ghosted) {
            // Cool muted slate X-ray silhouette — zero blinding white fog!
            mesh.material = getGhostMaterial(isDark, isBoneContext, variantMatCache.current, activePlanes);
          } else if (sys === "integumentary" || sys === "regional") {
            mesh.material = getAlphaMat(rec.baseMaterialKey, Math.min(0.45, finalAlpha), false);
          } else if (finalAlpha < 0.96) {
            mesh.material = getAlphaMat(rec.baseMaterialKey, finalAlpha, true);
          } else {
            mesh.material = baseMat;
          }
        }
      });
    });

    setSelectedMeshes(nextOutlineMeshes);
    invalidate();
  }, [
    loadedMap,
    materials,
    visibleSystems,
    systemOpacity,
    hiddenKeys,
    isolatedKeys,
    ghostOthers,
    selectedOrganId,
    hoveredKey,
    vesselFilter,
    showInvestingFascia,
    deepDiveOpen,
    activeProcessId,
    processHighlightIds,
    studyTopicId,
    studyClarity,
    studyModelUrl,
    studyCutaway,
    studyCutawayOrganIds,
    activeLessonModel,
    usingHdDeepDive,
    activeHdDeepDiveModel,
    hdDeepDiveState.hiddenPartIds,
    hdDeepDiveState.translucentShells,
    hdDeepDiveState.focusedPartId,
    studyRoles,
    studyHideLabels,
    quizHighlightIds,
    quizCorrectIds,
    quizWrongId,
    quizAwaitingPin,
    clipAxis,
    theme,
    invalidate,
  ]);

  // Camera fly-to goal
  useEffect(() => {
    if (!cameraGoal || cameraGoal.nonce === lastGoalNonce.current) return;
    lastGoalNonce.current = cameraGoal.nonce;
    cursorZoomRef.current = null;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced && controlsRef.current) {
      camera.position.set(...cameraGoal.position);
      controlsRef.current.target.set(...cameraGoal.target);
      controlsRef.current.update();
      activeGoal.current = null;
    } else {
      activeGoal.current = {
        pos: new THREE.Vector3(...cameraGoal.position),
        target: new THREE.Vector3(...cameraGoal.target),
      };
    }
    invalidate();
  }, [cameraGoal, camera, invalidate]);

  // Smooth WCAG 2.5.7 non-drag step controls (orbit, pitch, pan, zoom)
  useEffect(() => {
    if (!cameraStepQueue || cameraStepQueue.nonce === lastStepNonce.current || !controlsRef.current) return;
    lastStepNonce.current = cameraStepQueue.nonce;
    cursorZoomRef.current = null;
    const ctrl = controlsRef.current;
    const baseTarget = activeGoal.current?.target.clone() ?? ctrl.target.clone();
    const basePos = activeGoal.current?.pos.clone() ?? camera.position.clone();
    const offset = basePos.clone().sub(baseTarget);

    if (cameraStepQueue.kind === "rotate") {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraStepQueue.delta);
      basePos.copy(baseTarget).add(offset);
    } else if (cameraStepQueue.kind === "pitch") {
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.phi = Math.max(0.06, Math.min(Math.PI * 0.95, spherical.phi + cameraStepQueue.delta));
      offset.setFromSpherical(spherical);
      basePos.copy(baseTarget).add(offset);
    } else if (cameraStepQueue.kind === "panX" || cameraStepQueue.kind === "panY") {
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0).normalize();
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1).normalize();
      const panDist = Math.max(0.05, offset.length() * 0.18) * Math.sign(cameraStepQueue.delta);
      const shift = (cameraStepQueue.kind === "panX" ? right : up).multiplyScalar(panDist);
      baseTarget.add(shift);
      const clampDelta = clampOrbitTarget(baseTarget, DEFAULT_PAN_BOUNDS);
      basePos.add(shift).add(clampDelta);
    } else {
      const len = Math.max(0.1, Math.min(5.4, offset.length() * (1 + cameraStepQueue.delta)));
      offset.setLength(len);
      basePos.copy(baseTarget).add(offset);
    }

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      camera.position.copy(basePos);
      ctrl.target.copy(baseTarget);
      ctrl.update();
      activeGoal.current = null;
    } else {
      activeGoal.current = { pos: basePos, target: baseTarget };
    }
    invalidate();
  }, [cameraStepQueue, camera, invalidate]);

  // Kick demand-loop when Deep Dive auto-rotation toggles ON
  useEffect(() => {
    if (deepDiveOpen && deepDiveSpinning) invalidate();
  }, [deepDiveOpen, deepDiveSpinning, invalidate]);

  // On-demand frame loop: wakes GPU ONLY during camera ease, cursor zoom ease, or Deep-Dive float spin
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    let needsNextFrame = false;

    if (cursorZoomRef.current && controlsRef.current) {
      const cz = cursorZoomRef.current;
      const logRem = Math.log(cz.remainingFactor);
      const alpha = 1 - Math.exp(-16 * dt);
      const stepLog = logRem * alpha;
      const stepFactor = Math.exp(stepLog);
      const applied = applyCursorZoomStep(camera, controlsRef.current.target, cz.anchor, stepFactor, {
        minDistance: 0.055,
        maxDistance: 5.4,
        minSurfaceDistance: 0.028,
        hitSurface: cz.hitSurface,
        targetBounds: DEFAULT_PAN_BOUNDS,
      });
      controlsRef.current.update();
      const leftLog = logRem - stepLog;
      if (Math.abs(applied - 1) < 1e-4 || Math.abs(leftLog) < 0.0012) {
        cursorZoomRef.current = null;
      } else {
        cz.remainingFactor = Math.exp(leftLog);
        needsNextFrame = true;
      }
    }

    if (activeGoal.current && controlsRef.current) {
      const t = 1 - Math.exp(-8 * dt);
      camera.position.lerp(activeGoal.current.pos, t);
      controlsRef.current.target.lerp(activeGoal.current.target, t);
      controlsRef.current.update();
      if (
        camera.position.distanceTo(activeGoal.current.pos) < 0.004 &&
        controlsRef.current.target.distanceTo(activeGoal.current.target) < 0.004
      ) {
        activeGoal.current = null;
      } else {
        needsNextFrame = true;
      }
    }

    // Floating turntable choreography in Deep-Dive studio (pauses cleanly when user drags or clicks Pause)
    if (deepDiveOpen && deepDiveSpinning && !activeGoal.current && controlsRef.current) {
      floatClockRef.current += dt;
      const ctrl = controlsRef.current;
      const offset = camera.position.clone().sub(ctrl.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.34);
      camera.position.copy(ctrl.target).add(offset);
      ctrl.update();
      if (rootGroupRef.current) {
        rootGroupRef.current.position.y = Math.sin(floatClockRef.current * 1.8) * 0.006;
      }
      needsNextFrame = true;
    }

    const showStudyPinsNow = Boolean(studyTopicId && studyShowPins && !studyHideLabels && studyPins.length > 0);
    if ((showLabels || showStudyPinsNow) && !deepDiveOpen && allRecords.size > 0) {
      labelFrame.current++;
      if (labelFrame.current % 3 === 0 || !needsNextFrame) {
        const tmp = new THREE.Vector3();
        const isDark = theme === "dark";
        const rawPins: { organId: string; label: string; color: string; x: number; y: number }[] = [];

        if (showStudyPinsNow) {
          const conductionAnchors =
            studyOverlayKind === "conduction" ? getConductionPinWorldMap(allRecords) : {};
          const placedWorldAnchors: THREE.Vector3[] = [];

          for (const pin of studyPins) {
            let anchorWorld: THREE.Vector3 | null = null;
            if (pin.anchorKey && conductionAnchors[pin.anchorKey]) {
              anchorWorld = conductionAnchors[pin.anchorKey];
            } else {
              const rec = allRecords.get(pin.organId);
              if (!rec || !rec.meshes[0]?.visible) continue;
              // Exact on-surface mesh vertex facing the camera — NEVER floats in hollow bbox center!
              anchorWorld = computeOnSurfacePinAnchor(rec, camera.position, placedWorldAnchors);
            }
            if (!anchorWorld) continue;
            placedWorldAnchors.push(anchorWorld);

            tmp.copy(anchorWorld).project(camera);
            if (tmp.z > 1 || tmp.z < -1) continue;
            const x = (tmp.x * 0.5 + 0.5) * size.width;
            const y = (-tmp.y * 0.5 + 0.5) * size.height;
            if (x < 24 || x > size.width - 24 || y < 44 || y > size.height - 76) continue;
            rawPins.push({
              organId: pin.organId,
              label: pin.label,
              color: getStudyRoleHex(pin.role, isDark),
              x,
              y,
            });
          }
        } else {
          const priorityIds = new Set([
            "frontal_bone", "mandible", "body_of_sternum", "clavicle_r", "humerus_r",
            "hip_bone_r", "ilium_compact_bone_r", "femur_r", "patella_r", "tibia_r", "sacrum",
            "liver", "stomach", "spleen", "ascending_aorta", "superior_vena_cava",
            "superior_lobe_of_right_lung", "trachea", "kidney_r", "diaphragm", "sciatic_nerve_r",
            "vertebra_l6", "body_of_uterus", "cervix_of_uterus", "body_of_breast_l",
          ]);

          allRecords.forEach((rec) => {
            if (!rec.meshes[0]?.visible) return;
            if (!visibleSystems[rec.system]) return;
            if (!priorityIds.has(rec.organId) && rec.organId !== selectedOrganId) return;
            tmp.copy(rec.centroid).project(camera);
            if (tmp.z > 1 || tmp.z < -1) return;
            const x = (tmp.x * 0.5 + 0.5) * size.width;
            const y = (-tmp.y * 0.5 + 0.5) * size.height;
            if (x < 40 || x > size.width - 40 || y < 56 || y > size.height - 96) return;
            rawPins.push({
              organId: rec.organId,
              label: rec.displayName,
              color: SYSTEM_MAP[rec.system]?.accentHex ?? "#0e8a96",
              x,
              y,
            });
          });
        }

        const midX = size.width / 2;
        const cap = showStudyPinsNow ? (isMobile ? 3 : 4) : isMobile ? 4 : 7;
        const leftItems = rawPins.filter((p) => p.x < midX).sort((a, b) => a.y - b.y).slice(0, cap);
        const rightItems = rawPins.filter((p) => p.x >= midX).sort((a, b) => a.y - b.y).slice(0, cap);

        const layoutSide = (items: typeof leftItems, side: "left" | "right"): LeaderPin[] => {
          let lastY = 64;
          return items.map(({ organId, label, color, x, y }) => {
            const tagY = Math.max(lastY + 32, Math.min(size.height - 108, y));
            lastY = tagY;
            const margin = isMobile ? 88 : 138;
            // Place pills cleanly outside the heart silhouette so labels never obscure the vessels
            const outerTarget =
              side === "left"
                ? Math.min(x - (isMobile ? 42 : 76), size.width * (isMobile ? 0.30 : 0.27))
                : Math.max(x + (isMobile ? 42 : 76), size.width * (isMobile ? 0.70 : 0.73));
            const tagX =
              side === "left"
                ? Math.max(margin, Math.min(x - 24, outerTarget))
                : Math.min(size.width - margin, Math.max(x + 24, outerTarget));
            return {
              organId,
              label,
              anchorX: x,
              anchorY: y,
              tagX,
              tagY,
              side,
              color,
            };
          });
        };
        onPinsUpdate([...layoutSide(leftItems, "left"), ...layoutSide(rightItems, "right")]);
      }
    }

    if (needsNextFrame) {
      invalidate();
    }
  });

  useEffect(() => {
    const showStudyPinsNow = Boolean(studyTopicId && studyShowPins && !studyHideLabels && studyPins.length > 0);
    if ((!showLabels && !showStudyPinsNow) || deepDiveOpen) onPinsUpdate([]);
  }, [showLabels, studyTopicId, studyShowPins, studyHideLabels, studyPins, deepDiveOpen, onPinsUpdate]);

  const pickBest = (e: ThreeEvent<PointerEvent>) => {
    for (const hit of e.intersections) {
      const mesh = hit.object;
      // Check FULL ancestor chain so hidden system groups (group.visible = false) NEVER swallow taps!
      if (!isObjectTreeVisible(mesh)) continue;
      const ud = mesh.userData as {
        organId?: string;
        displayName?: string;
        system?: SystemSlug;
        isOuterShell?: boolean;
      };
      if (!ud?.organId) continue;
      // In Deep Dive HD mode, pass hover/clicks through translucent outer capsules onto internal papillae/vasculature
      if (usingHdDeepDive && ud.isOuterShell && hdDeepDiveState.translucentShells && e.intersections.length > 1) {
        continue;
      }
      // In Study Mode, let clicks/hovers pass right through translucent glass context/septum shells onto inner valves/coronaries
      if (
        studyTopicId &&
        (studyRoles[ud.organId] === "context" || studyRoles[ud.organId] === "septum") &&
        e.intersections.length > 1
      ) {
        continue;
      }
      if (
        (ud.system === "integumentary" || ud.system === "regional") &&
        (systemOpacity[ud.system] ?? 0.36) < 0.45 &&
        e.intersections.length > 1
      ) {
        continue;
      }
      return ud;
    }
    return null;
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    // Do NOT stopPropagation here so OrbitControls always receives drag/pinch gestures.
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (activePointersRef.current.size > 1) {
      multiTouchRef.current = true;
      tapStartRef.current = null;
      return;
    }
    const downHit = pickBest(e);
    tapStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ts: performance.now(),
      pointerId: e.pointerId,
      pointerType: e.pointerType || "touch",
      button: e.button,
      organId: downHit?.organId ?? null,
    };
  };

  const commitOrganTap = useCallback(
    (organId: string) => {
      if (usingHdDeepDive) {
        const nextFocused = hdDeepDiveState.focusedPartId === organId ? null : organId;
        hdDeepDiveActions.setFocusedPart(nextFocused);
        return;
      }
      const st = useAnatomyStore.getState();
      if (st.quizAwaitingPin) {
        onPinClick(organId);
        return;
      }
      if (st.peelMode) {
        hideKey(organId);
        return;
      }
      const rec = allRecords.get(organId);
      const m = manifestRef.current;
      if (rec && m) {
        const organMeta =
          rec.manifestOrgan ?? createFallbackManifestOrgan(rec.organId, rec.displayName, rec.system, rec.organId);
        selectOrgan(rec.organId, resolveOrganInfo(organMeta, m, rec.meshExtras), true);
      }
    },
    [usingHdDeepDive, hdDeepDiveState.focusedPartId, allRecords, hideKey, onPinClick, selectOrgan]
  );

  useEffect(() => {
    commitTapRef.current = commitOrganTap;
  }, [commitOrganTap]);

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    const start = tapStartRef.current;
    tapStartRef.current = null;

    const isTap = evaluateTapGesture(
      start,
      {
        x: e.clientX,
        y: e.clientY,
        ts: performance.now(),
        pointerId: e.pointerId,
        pointerType: e.pointerType || start?.pointerType || "touch",
        button: e.button,
      },
      multiTouchRef.current
    );
    if (!isTap) return;

    // Prefer exact hit at lift point, falling back to pointerdown hit if a finger rolled
    // slightly off a thin nerve, vessel, or muscle fiber within the touch slop threshold.
    const organId = pickBest(e)?.organId ?? start?.organId;
    if (!organId) return;

    e.stopPropagation();
    lastTapSelectAtRef.current = performance.now();
    commitOrganTap(organId);
  };

  const handlePointerCancel = () => {
    tapStartRef.current = null;
  };

  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const hit = e.intersections.find((h) => isObjectTreeVisible(h.object) && h.object.userData?.organId);
    const id = hit?.object.userData?.organId as string | undefined;
    if (!id) return;
    const rec = allRecords.get(id);
    if (!rec) return;
    const sz = new THREE.Vector3();
    rec.bbox.getSize(sz);
    const dist = Math.max(0.28, Math.min(1.5, sz.length() * 2.05));
    activeGoal.current = {
      pos: rec.centroid.clone().add(new THREE.Vector3(dist * 0.28, dist * 0.12, dist)),
      target: rec.centroid.clone(),
    };
    invalidate();
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "touch" || isInteracting || (deepDiveOpen && !usingHdDeepDive)) return;
    const now = performance.now();
    if (now - lastHoverTs.current < 33) return;
    lastHoverTs.current = now;
    e.stopPropagation();
    const hit = pickBest(e);
    if (hit?.organId && hit.displayName) {
      gl.domElement.style.cursor = peelMode ? "crosshair" : "pointer";
      setHovered(hit.organId, hit.displayName, { x: e.clientX, y: e.clientY });
      if (usingHdDeepDive) hdDeepDiveActions.setHoveredPartName(hit.displayName);
    } else {
      gl.domElement.style.cursor = "grab";
      setHovered(null, null, null);
      if (usingHdDeepDive) hdDeepDiveActions.setHoveredPartName(null);
    }
  };

  const handlePointerOut = () => {
    gl.domElement.style.cursor = "grab";
    setHovered(null, null, null);
    if (usingHdDeepDive) hdDeepDiveActions.setHoveredPartName(null);
  };

  const handleOrbitStart = () => {
    activeGoal.current = null;
    cursorZoomRef.current = null;
    if (deepDiveOpen && deepDiveSpinning) setDeepDiveSpinning(false);
    if (dragTimerRef.current) window.clearTimeout(dragTimerRef.current);
    onInteractingChange(true);
    setHovered(null, null, null);
  };

  const handleOrbitChange = () => {
    const ctrl = controlsRef.current;
    if (ctrl) {
      const delta = clampOrbitTarget(ctrl.target, DEFAULT_PAN_BOUNDS);
      if (delta.lengthSq() > 0) camera.position.add(delta);
    }
    invalidate();
  };

  const handleOrbitEnd = () => {
    if (dragTimerRef.current) window.clearTimeout(dragTimerRef.current);
    dragTimerRef.current = window.setTimeout(() => {
      onInteractingChange(false);
      invalidate();
    }, 180);
  };

  const handleGizmoDirection = useCallback(
    (dir: [number, number, number]) => {
      const ctrl = controlsRef.current;
      if (!ctrl) return;
      cursorZoomRef.current = null;
      // Rotate smoothly around the user's CURRENT target (skull, ribs, heart, etc.) at current zoom distance!
      const curTarget = ctrl.target.clone();
      const radius = Math.max(0.18, Math.min(5.2, camera.position.distanceTo(curTarget)));
      const nextPos = curTarget.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(radius));
      activeGoal.current = { pos: nextPos, target: curTarget };
      invalidate();
    },
    [camera, invalidate]
  );

  const shadowKey = `${sex}_${Object.entries(visibleSystems).filter(([, v]) => v).map(([k]) => k).join(",")}_${loadedMap.size}_${deepDiveOpen}`;

  return (
    <>
      <StudioEnvironment />

      <hemisphereLight
        args={[
          "#f5f9ff",
          theme === "dark" ? "#26354e" : "#cdd7e3",
          activeProcessId ? 0.24 : theme === "dark" ? 0.44 : 0.34,
        ]}
      />
      <directionalLight
        position={[2.1, 2.8, 2.6]}
        intensity={
          activeProcessId
            ? 1.05
            : studyTopicId
              ? theme === "dark" ? 1.55 : 1.38
              : theme === "dark" ? 1.52 : 1.24
        }
        color="#fff9f0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1.15}
        shadow-camera-right={1.15}
        shadow-camera-top={2.0}
        shadow-camera-bottom={-0.15}
        shadow-camera-near={0.5}
        shadow-camera-far={7.5}
        shadow-bias={-0.00025}
        shadow-normalBias={0.0035}
      />
      <directionalLight
        position={[-2.4, 1.5, 1.4]}
        intensity={activeProcessId ? 0.36 : studyTopicId ? 0.42 : theme === "dark" ? 0.62 : 0.54}
        color="#dce9fa"
      />
      <directionalLight
        position={[0.3, 2.1, -2.6]}
        intensity={activeProcessId ? 0.55 : studyTopicId ? 0.85 : theme === "dark" ? 1.05 : 0.92}
        color="#e8f3ff"
      />

      {/* Baked once per scene/layer change (frames={1}) — eliminates 30% per-frame GPU drag */}
      {!deepDiveOpen && (
        <ContactShadows
          key={shadowKey}
          frames={1}
          position={[0, 0.003, 0]}
          opacity={theme === "dark" ? 0.42 : 0.26}
          scale={1.9}
          blur={2.4}
          far={1.2}
        />
      )}

      <group
        ref={rootGroupRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onDoubleClick={handleDoubleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      />

      {studyTopicId && studyOverlayKind && (
        <HeartAnatomicalOverlays
          kind={studyOverlayKind}
          records={allRecords}
          isDark={theme === "dark"}
        />
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.085}
        screenSpacePanning={true}
        zoomToCursor={true}
        touches={ORBIT_TOUCH_CONFIG}
        rotateSpeed={0.75}
        panSpeed={0.9}
        minDistance={0.055}
        maxDistance={5.4}
        minPolarAngle={0.05}
        maxPolarAngle={Math.PI * 0.96}
        onStart={handleOrbitStart}
        onChange={handleOrbitChange}
        onEnd={handleOrbitEnd}
      />

      {!deepDiveOpen && <OrientationGizmo isMobile={isMobile} onSelectDirection={handleGizmoDirection} />}
      <PostProcessingEffects
        selectedMeshes={selectedMeshes}
        isMobile={isMobile}
        isInteracting={isInteracting}
        studyMode={Boolean(studyTopicId)}
        studyHasLesion={Object.values(studyRoles).includes("lesion")}
        spotlightActive={
          Boolean(selectedOrganId) &&
          !deepDiveOpen &&
          !activeProcessId &&
          !studyTopicId &&
          !quizAwaitingPin &&
          quizHighlightIds.length === 0 &&
          quizCorrectIds.length === 0 &&
          !quizWrongId
        }
        spotlightFamily={
          selectedMeshes.some((m) => m.userData?.system === "nervous")
            ? "nerve"
            : selectedOrganId && allRecords.get(selectedOrganId)?.baseMaterialKey === "vein"
              ? "vein"
              : "default"
        }
        selectionIsNerve={!activeProcessId && !studyTopicId && selectedMeshes.some((m) => m.userData?.system === "nervous")}
      />
    </>
  );
}

interface ViewportProps {
  onPinClick: (organId: string) => void;
  isMobile: boolean;
}

export function AnatomyViewport({ onPinClick, isMobile }: ViewportProps) {
  const [contextLost, setContextLost] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [pins, setPins] = useState<LeaderPin[]>([]);
  const selectByIdRef = useRef<(organId: string) => void>(() => {});
  const lastTapSelectAtRef = useRef(0);
  const multiTouchRef = useRef(false);

  const hoveredName = useAnatomyStore((s) => s.hoveredName);
  const hoverPos = useAnatomyStore((s) => s.hoverPos);
  const peelMode = useAnatomyStore((s) => s.peelMode);
  const deepDiveOpen = useAnatomyStore((s) => s.deepDiveOpen);
  const quizAwaitingPin = useAnatomyStore((s) => s.quizAwaitingPin);
  const studyHideLabels = useAnatomyStore((s) => s.studyHideLabels);
  const loadingProgress = useAnatomyStore((s) => s.loadingProgress);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const hdDeepDiveState = useHdDeepDiveState();
  const isHdDeepDiveActive = Boolean(deepDiveOpen && hdDeepDiveState.activeEntry && hdDeepDiveState.renderMode === "hd");

  const handleInteractingChange = useCallback((v: boolean) => setIsInteracting(v), []);
  const activeLoads = Object.entries(loadingProgress);

  return (
    <div
      className="canvas-backdrop relative h-full w-full overflow-hidden select-none"
      role="region"
      aria-label="Interactive 3D human anatomy model viewer"
    >
      <Canvas
        frameloop="demand"
        shadows
        dpr={isInteracting ? 1 : isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0.46, 0.84, 3.74], fov: 35, near: 0.0035, far: 24 }}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
        style={{ touchAction: "none" }}
        aria-hidden="true"
        onPointerMissed={() => {
          if (multiTouchRef.current || performance.now() - lastTapSelectAtRef.current < 180) return;
          if (!quizAwaitingPin && !peelMode && !deepDiveOpen) selectOrgan(null, null, false);
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          dom.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          dom.addEventListener("webglcontextrestored", () => setContextLost(false));
        }}
      >
        <RealAnatomyScene
          onPinsUpdate={setPins}
          onPinClick={onPinClick}
          onSelectRecordById={(fn) => {
            selectByIdRef.current = fn;
          }}
          onInteractingChange={handleInteractingChange}
          lastTapSelectAtRef={lastTapSelectAtRef}
          multiTouchRef={multiTouchRef}
          isInteracting={isInteracting}
          isMobile={isMobile}
        />
      </Canvas>

      {/* Non-blocking Progressive GLB Streaming HUD */}
      {activeLoads.length > 0 && (
        <div
          className="pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
          style={{
            background: "var(--surface-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: "var(--accent)" }} />
          <span>
            Streaming {SYSTEM_MAP[activeLoads[0][0] as SystemSlug]?.shortName ?? activeLoads[0][0]}
            {activeLoads.length > 1 ? ` (+${activeLoads.length - 1})` : ""} · {activeLoads[0][1]}%
          </span>
        </div>
      )}

      <LeaderLineLabels pins={pins} onSelect={(id) => selectByIdRef.current(id)} />

      {/* Subtle desktop hover tooltip (also active for internal sub-structures in HD Deep Dive mode) */}
      {!isMobile &&
        !isInteracting &&
        (!deepDiveOpen || isHdDeepDiveActive) &&
        hoveredName &&
        hoverPos &&
        !quizAwaitingPin &&
        !studyHideLabels && (
        <div
          className="pointer-events-none fixed z-40 rounded border px-2.5 py-1 text-xs font-medium"
          style={{
            left: Math.min(hoverPos.x + 14, window.innerWidth - 240),
            top: Math.max(12, hoverPos.y - 34),
            background: "var(--surface-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          {peelMode ? `Hide: ${hoveredName}` : hoveredName}
        </div>
      )}

      {contextLost && (
        <div
          className="absolute inset-x-4 top-4 z-50 mx-auto max-w-md rounded-md border px-4 py-3 text-sm"
          style={{
            background: "var(--surface-panel)",
            borderColor: "#d97706",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          3D graphics context paused — restoring automatically. Structure Tree, Search, and Quizzes remain usable.
        </div>
      )}
    </div>
  );
}
