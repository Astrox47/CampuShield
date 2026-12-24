import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls, OrthographicCamera } from "@react-three/drei";
import * as THREE from "three";
import { getEffectiveDeviceStatus, getFloorLabel } from "../../campusStore";
import { ZONES } from "../../sample";

const FLOOR_HEIGHT = 1.15;
const CUTAWAY_STEP = 1.75;

function getThemePalette(dark) {
  if (dark) {
    return {
      bg: "#121416",
      slabTop: "#1C2026",
      slabEdge: "#15181D",
      slabBase: "#0E1013",
      road: "#232830",
      roadMark: "#39414D",
      walkway: "#262C35",
      patchAdmin: "#20252E",
      patchCore: "#1E252D",
      patchLab: "#1F2625",
      patchWifi: "#242429",
      patchPerimeter: "#20242A",
      treeTrunk: "#4B3E35",
      treeLeaf: "#2E4C3E",
      buildingStone: "#2E343E",
      buildingLight: "#363D49",
      buildingTrim: "#464F5E",
      floorSlab: "#272D36",
      floorWall: "#323A46",
      roomPad: "#21262E",
      roomActive: "#25344A",
      roof: "#232830",
      windowBg: "#E8C374",
      windowEmissive: "#E2B55A",
      windowDim: "#465264",
      accent: "#7AA7F0",
      critical: "#F97066",
      medium: "#F2B441",
      suppressed: "#9BA3AE",
      ok: "#5FD39A",
      carColors: ["#5B6B80", "#7D8FA6", "#4D647D", "#8E9AAF"],
      personColor: "#C8D0DB",
    };
  }
  return {
    bg: "#F6F7F8",
    slabTop: "#E9ECEF",
    slabEdge: "#D3D8DF",
    slabBase: "#C0C7D0",
    road: "#C9D0D9",
    roadMark: "#ECEFF3",
    walkway: "#DCE1E8",
    patchAdmin: "#DFE5EE",
    patchCore: "#DCE5EB",
    patchLab: "#DFEAE4",
    patchWifi: "#E6E4DC",
    patchPerimeter: "#E1E4E9",
    treeTrunk: "#7C6655",
    treeLeaf: "#5E8B6E",
    buildingStone: "#FFFFFF",
    buildingLight: "#F2F4F7",
    buildingTrim: "#CBD2DC",
    floorSlab: "#F7F8FA",
    floorWall: "#DCE1E8",
    roomPad: "#EAECEF",
    roomActive: "#DCE8FA",
    roof: "#D5DBE3",
    windowBg: "#8FA7C2",
    windowEmissive: "#000000",
    windowDim: "#9BAAB9",
    accent: "#1F5FBF",
    critical: "#B42318",
    medium: "#8A5300",
    suppressed: "#5B626C",
    ok: "#067647",
    carColors: ["#4A5568", "#64748B", "#3B4A5A", "#1F5FBF"],
    personColor: "#3A434F",
  };
}

function DistrictPatch({ district, pal, dimmed }) {
  const { patch } = district;
  const colorMap = {
    admin: pal.patchAdmin,
    core: pal.patchCore,
    lab: pal.patchLab,
    wifi: pal.patchWifi,
    perimeter: pal.patchPerimeter,
  };
  return (
    <group position={[patch.x, 0.02, patch.z]}>
      <mesh receiveShadow>
        <boxGeometry args={[patch.w, 0.04, patch.d]} />
        <meshStandardMaterial
          color={colorMap[district.filterKey] || pal.patchLab}
          transparent={dimmed}
          opacity={dimmed ? 0.3 : 1}
        />
      </mesh>
      <Html
        position={[-patch.w / 2 + 0.4, 0.08, -patch.d / 2 + 0.45]}
        style={{ pointerEvents: "none" }}
        zIndexRange={[1, 0]}
      >
        <div
          className="mono"
          style={{
            fontSize: 10,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--d)",
            whiteSpace: "nowrap",
            opacity: dimmed ? 0.35 : 0.85,
          }}
        >
          {district.label}
        </div>
      </Html>
    </group>
  );
}

function LivingTraffic({ pal, hiddenTab }) {
  const carRef = useRef();
  const walkerRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const cars = useMemo(
    () => [
      { axis: "z", lane: -0.65, speed: 2.2, phase: 0, dir: 1 },
      { axis: "z", lane: 0.65, speed: 2.5, phase: 14, dir: -1 },
      { axis: "z", lane: -0.65, speed: 1.9, phase: 22, dir: 1 },
      { axis: "x", lane: -2.6, speed: 2.8, phase: 5, dir: 1 },
      { axis: "x", lane: -1.6, speed: 2.3, phase: 19, dir: -1 },
      { axis: "x", lane: -2.6, speed: 2.4, phase: 29, dir: 1 },
    ],
    []
  );

  const walkers = useMemo(
    () =>
      Array.from({ length: 16 }, (_, idx) => ({
        group: idx % 3, // 0: academic path NS, 1: academic path EW, 2: library/plaza walk
        speed: 0.55 + (idx % 4) * 0.14,
        phase: idx * 2.1,
        offset: ((idx % 3) - 1) * 0.28,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (hiddenTab || document.hidden) return;
    const t = clock.getElapsedTime();

    if (carRef.current) {
      cars.forEach((c, i) => {
        if (c.axis === "z") {
          const span = 33;
          const raw = ((t * c.speed + c.phase) % span) - span / 2;
          const z = c.dir > 0 ? raw : -raw;
          dummy.position.set(c.lane, 0.18, z);
          dummy.rotation.set(0, 0, 0);
        } else {
          const span = 40;
          const raw = ((t * c.speed + c.phase) % span) - span / 2;
          const x = c.dir > 0 ? raw : -raw;
          dummy.position.set(x, 0.18, c.lane);
          dummy.rotation.set(0, Math.PI / 2, 0);
        }
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        carRef.current.setMatrixAt(i, dummy.matrix);
      });
      carRef.current.instanceMatrix.needsUpdate = true;
    }

    if (walkerRef.current) {
      walkers.forEach((w, i) => {
        const ping = Math.sin(t * w.speed + w.phase);
        if (w.group === 0) {
          dummy.position.set(-11.5 + w.offset, 0.18, 7.7 + ping * 5.6);
        } else if (w.group === 1) {
          dummy.position.set(-11.5 + ping * 6.8, 0.18, 7.7 + w.offset);
        } else {
          dummy.position.set(11.5 + ping * 3.1, 0.18, 10.2 + w.offset);
        }
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        walkerRef.current.setMatrixAt(i, dummy.matrix);
      });
      walkerRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={carRef} args={[null, null, cars.length]} castShadow>
        <boxGeometry args={[0.42, 0.24, 0.78]} />
        <meshStandardMaterial color={pal.accent} roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={walkerRef} args={[null, null, walkers.length]}>
        <sphereGeometry args={[0.11, 6, 6]} />
        <meshStandardMaterial color={pal.personColor} />
      </instancedMesh>
    </group>
  );
}

function CampusGround({ districts, pal, zoneFilter, dimmedAll }) {
  const treePositions = useMemo(
    () => [
      [-21.5, -16], [-18.5, -16.2], [-21.5, -6], [-21.5, -2],
      [21.5, -15.5], [21.5, -7], [21.5, 1], [21.5, 13],
      [-21.5, 4], [-21.5, 13], [-19.8, 16.2], [-12.5, 16.5],
      [6, -15.5], [17, -15.5], [19.8, 15.5], [14.5, 15.2],
      [-2.8, -5.5], [3.2, -5.5], [-2.8, 12], [6.5, 12.2],
    ],
    []
  );

  const trunkRef = useRef();
  const crownRef = useRef();

  useFrame(() => {
    if (!trunkRef.current || !crownRef.current || trunkRef.current.userData.ready) return;
    const dummy = new THREE.Object3D();
    treePositions.forEach(([x, z], idx) => {
      const scale = 0.85 + ((idx * 37) % 10) * 0.03;
      dummy.position.set(x, 0.25 * scale, z);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.82 * scale, z);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      crownRef.current.setMatrixAt(idx, dummy.matrix);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    crownRef.current.instanceMatrix.needsUpdate = true;
    trunkRef.current.userData.ready = true;
  });

  return (
    <group>
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[48, 0.5, 38]} />
        <meshStandardMaterial color={pal.slabTop} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.85, 0]}>
        <boxGeometry args={[47.6, 0.7, 37.6]} />
        <meshStandardMaterial color={pal.slabEdge} roughness={0.95} />
      </mesh>
      <mesh position={[0, -1.45, 0]}>
        <boxGeometry args={[46.8, 0.5, 36.8]} />
        <meshStandardMaterial color={pal.slabBase} roughness={0.95} />
      </mesh>

      {districts.map((d) => (
        <DistrictPatch
          key={d.id}
          district={d}
          pal={pal}
          dimmed={dimmedAll || (zoneFilter !== "all" && d.filterKey !== zoneFilter)}
        />
      ))}

      <mesh position={[0, 0.035, 0.2]} receiveShadow>
        <boxGeometry args={[3.2, 0.03, 35.6]} />
        <meshStandardMaterial color={pal.road} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.036, -2.1]} receiveShadow>
        <boxGeometry args={[42, 0.03, 2.8]} />
        <meshStandardMaterial color={pal.road} roughness={0.95} />
      </mesh>
      {[-14, -10, -6, 2, 6, 10, 14].map((z) => (
        <mesh key={`ns-${z}`} position={[0, 0.055, z]}>
          <boxGeometry args={[0.14, 0.01, 1.4]} />
          <meshStandardMaterial color={pal.roadMark} />
        </mesh>
      ))}
      {[-17, -13, -9, -5, 5, 9, 13, 17].map((x) => (
        <mesh key={`ew-${x}`} position={[x, 0.055, -2.1]}>
          <boxGeometry args={[1.4, 0.01, 0.14]} />
          <meshStandardMaterial color={pal.roadMark} />
        </mesh>
      ))}

      <mesh position={[-11.5, 0.04, 7.7]} receiveShadow>
        <boxGeometry args={[1.4, 0.02, 13]} />
        <meshStandardMaterial color={pal.walkway} />
      </mesh>
      <mesh position={[-11.5, 0.04, 7.7]} receiveShadow>
        <boxGeometry args={[16, 0.02, 1.3]} />
        <meshStandardMaterial color={pal.walkway} />
      </mesh>
      <mesh position={[11.5, 0.04, 2]} receiveShadow>
        <boxGeometry args={[1.8, 0.02, 8.5]} />
        <meshStandardMaterial color={pal.walkway} />
      </mesh>

      <instancedMesh ref={trunkRef} args={[null, null, treePositions.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.13, 0.5, 6]} />
        <meshStandardMaterial color={pal.treeTrunk} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[null, null, treePositions.length]} castShadow>
        <coneGeometry args={[0.52, 1.15, 7]} />
        <meshStandardMaterial color={pal.treeLeaf} roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

function WindowGrid({ width, floors, zPos, pal, activeGlow, boostExam, faded }) {
  const cols = Math.max(2, Math.floor(width / 1.15));
  const items = [];
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const x = -((cols - 1) * 0.95) / 2 + c * 0.95;
      const y = 0.58 + f * FLOOR_HEIGHT;
      const lit = activeGlow && (boostExam ? true : (f + c) % 3 !== 0);
      items.push({ key: `${f}-${c}`, x, y, lit });
    }
  }
  return (
    <group>
      {items.map((w) => (
        <mesh key={w.key} position={[w.x, w.y, zPos]}>
          <boxGeometry args={[0.46, 0.44, 0.06]} />
          <meshStandardMaterial
            color={w.lit ? pal.windowBg : pal.windowDim}
            emissive={w.lit ? pal.windowEmissive : "#000000"}
            emissiveIntensity={w.lit ? (boostExam ? 1.2 : 0.85) : 0}
            transparent={faded}
            opacity={faded ? 0.2 : 1}
          />
        </mesh>
      ))}
    </group>
  );
}

function BuildingShell({ building, pal, dark, exam, faded }) {
  const [w, d] = building.size;
  const h = building.floors * FLOOR_HEIGHT;
  const isLab = building.zone === "lab";
  const isExamFocus = building.id === "presidency" || building.id === "itc";
  // Labs are busier during NORMAL_TERM; exam/admin/core buildings glow brighter during EXAM_PERIOD
  const activeGlow = exam ? isExamFocus || (!dark && isExamFocus) : isLab || isExamFocus;
  const showWindowLight = dark ? activeGlow : exam && isExamFocus;
  const matProps = { transparent: faded, opacity: faded ? 0.18 : 1, roughness: 0.78 };

  return (
    <group>
      <mesh position={[0, 0.08, 0]} castShadow={!faded} receiveShadow>
        <boxGeometry args={[w + 0.4, 0.16, d + 0.4]} />
        <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
      </mesh>
      <mesh position={[0, 0.16 + h / 2, 0]} castShadow={!faded} receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={building.style === "datacenter" ? pal.buildingLight : pal.buildingStone}
          {...matProps}
        />
      </mesh>
      <mesh position={[0, 0.16 + h + 0.09, 0]} castShadow={!faded}>
        <boxGeometry args={[w + 0.16, 0.18, d + 0.16]} />
        <meshStandardMaterial color={pal.roof} {...matProps} />
      </mesh>
      <WindowGrid
        width={w - 0.8}
        floors={building.floors}
        zPos={d / 2 + 0.02}
        pal={pal}
        activeGlow={showWindowLight}
        boostExam={Boolean(exam && isExamFocus)}
        faded={faded}
      />

      {building.style === "presidency" && (
        <group>
          {[-2.4, -1.45, -0.5, 0.5, 1.45, 2.4].map((cx) => (
            <mesh key={cx} position={[cx, 0.16 + (h - 0.3) / 2, d / 2 + 0.35]} castShadow={!faded}>
              <cylinderGeometry args={[0.13, 0.15, h - 0.2, 8]} />
              <meshStandardMaterial color={pal.buildingLight} {...matProps} />
            </mesh>
          ))}
          <mesh position={[0, 0.16 + h + 0.42, 0.2]} castShadow={!faded}>
            <boxGeometry args={[3.4, 0.45, 2.8]} />
            <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
          </mesh>
          <mesh position={[0, 0.16 + h + 1.05, 0.2]} castShadow={!faded}>
            <cylinderGeometry args={[0.95, 1.25, 0.9, 10]} />
            <meshStandardMaterial color={pal.buildingLight} {...matProps} />
          </mesh>
          <mesh position={[0, 0.16 + h + 0.42, d / 2 + 0.22]}>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 12]} />
            <meshStandardMaterial color={pal.windowBg} {...matProps} />
          </mesh>
          <mesh position={[2.6, 0.16 + h + 1.15, 0.6]}>
            <cylinderGeometry args={[0.04, 0.04, 2.2, 6]} />
            <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
          </mesh>
          <mesh position={[2.98, 0.16 + h + 1.95, 0.6]}>
            <boxGeometry args={[0.72, 0.4, 0.04]} />
            <meshStandardMaterial color={pal.accent} {...matProps} />
          </mesh>
        </group>
      )}

      {building.style === "datacenter" && (
        <group>
          <mesh position={[0, 0.16 + h / 2, d / 2 + 0.12]}>
            <boxGeometry args={[2.3, h - 0.4, 0.2]} />
            <meshStandardMaterial
              color={dark ? "#1B2838" : "#647B96"}
              emissive={dark ? "#1F5FBF" : "#000000"}
              emissiveIntensity={dark ? 0.35 : 0}
              {...matProps}
            />
          </mesh>
          {[-2.1, -0.7].map((hx) => (
            <mesh key={hx} position={[hx, 0.16 + h + 0.42, -0.8]} castShadow={!faded}>
              <boxGeometry args={[1.05, 0.48, 1.2]} />
              <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
            </mesh>
          ))}
          <mesh position={[2.0, 0.16 + h + 1.1, -1.0]}>
            <cylinderGeometry args={[0.04, 0.06, 2.0, 6]} />
            <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
          </mesh>
          <mesh position={[1.1, 0.16 + h + 0.85, 0.7]}>
            <cylinderGeometry args={[0.03, 0.05, 1.5, 6]} />
            <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
          </mesh>
          <mesh position={[2.2, 0.16 + h + 0.65, 1.0]} rotation={[0.5, -0.6, 0]}>
            <cylinderGeometry args={[0.62, 0.18, 0.3, 12]} />
            <meshStandardMaterial color={pal.buildingLight} {...matProps} />
          </mesh>
        </group>
      )}

      {building.style === "fci" && (
        <mesh position={[-1.4, 0.16 + h + 0.35, -0.7]} castShadow={!faded}>
          <boxGeometry args={[2.8, 0.6, 2.4]} />
          <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
        </mesh>
      )}

      {building.style === "eng" && (
        <group>
          {[-1.7, 0, 1.7].map((sx) => (
            <mesh key={sx} position={[sx, 0.16 + h + 0.36, 0]} rotation={[0, 0, 0.25]} castShadow={!faded}>
              <boxGeometry args={[1.2, 0.42, d - 0.6]} />
              <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
            </mesh>
          ))}
        </group>
      )}

      {building.style === "sci" && (
        <mesh position={[0, 0.16 + h * 0.72, 0]} castShadow={!faded}>
          <boxGeometry args={[w + 0.8, 0.6, 1.2]} />
          <meshStandardMaterial color={pal.accent} {...matProps} />
        </mesh>
      )}

      {building.style === "com" && (
        <mesh position={[0, 0.55, d / 2 + 0.35]} castShadow={!faded}>
          <boxGeometry args={[w - 1.2, 0.7, 0.65]} />
          <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
        </mesh>
      )}

      {building.style === "library" && (
        <group>
          <mesh position={[0, 0.05, d / 2 + 1.5]} receiveShadow>
            <boxGeometry args={[w + 1.2, 0.04, 2.5]} />
            <meshStandardMaterial color={pal.walkway} {...matProps} />
          </mesh>
          <mesh position={[-2.6, 1.0, d / 2 + 1.6]}>
            <cylinderGeometry args={[0.05, 0.07, 1.9, 6]} />
            <meshStandardMaterial color={pal.buildingTrim} {...matProps} />
          </mesh>
          <mesh position={[-2.6, 1.95, d / 2 + 1.6]}>
            <boxGeometry args={[0.35, 0.12, 0.35]} />
            <meshStandardMaterial color={pal.accent} {...matProps} />
          </mesh>
        </group>
      )}

      {building.style === "gate" && (
        <group>
          <mesh position={[-2.0, 1.3, 0]} castShadow={!faded}>
            <boxGeometry args={[4.2, 0.14, 1.6]} />
            <meshStandardMaterial color={pal.roof} {...matProps} />
          </mesh>
          <mesh position={[-2.0, 0.55, 0.55]}>
            <boxGeometry args={[3.2, 0.08, 0.08]} />
            <meshStandardMaterial color={pal.critical} {...matProps} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function SecurityOverlays({ building, security, pal, selected, hiddenTab }) {
  const pulseRef = useRef();
  const rippleRef = useRef();
  const beaconRef = useRef();

  const [w, d] = building.size;
  const baseRadius = Math.max(w, d) * 0.64;
  const h = building.floors * FLOOR_HEIGHT;

  useFrame(({ clock }) => {
    if (hiddenTab || document.hidden) return;
    const t = clock.getElapsedTime();

    if (pulseRef.current && (security.status === "critical" || security.status === "medium")) {
      const speed = security.status === "critical" ? 4.2 : 2.1;
      const s = 1 + Math.sin(t * speed) * 0.09;
      pulseRef.current.scale.set(s, s, 1);
      pulseRef.current.material.opacity = 0.6 + Math.sin(t * speed) * 0.3;
    }

    if (rippleRef.current && security.status === "suppressed") {
      const cycle = (t * 0.45) % 1;
      const s = 0.85 + cycle * 0.48;
      rippleRef.current.scale.set(s, s, 1);
      rippleRef.current.material.opacity = (1 - cycle) * 0.38;
    }

    if (beaconRef.current && security.status === "critical") {
      beaconRef.current.scale.setScalar(1 + Math.sin(t * 5) * 0.22);
    }
  });

  const affectedFloor = security.affectedFloors?.size ? [...security.affectedFloors][0] : null;
  const beaconY = selected && affectedFloor
    ? (affectedFloor - 1) * CUTAWAY_STEP + 0.95
    : affectedFloor
      ? affectedFloor * FLOOR_HEIGHT + 0.3
      : h + 0.6;

  return (
    <group>
      {/* Critical / Medium pulsing perimeter ring */}
      {(security.status === "critical" || security.status === "medium") && (
        <mesh ref={pulseRef} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[baseRadius, baseRadius + 0.42, 40]} />
          <meshBasicMaterial
            color={security.status === "critical" ? pal.critical : pal.medium}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Suppressed lab noise: faint grey expanding ripple only */}
      {security.status === "suppressed" && (
        <mesh ref={rippleRef} position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[baseRadius, baseRadius + 0.25, 36]} />
          <meshBasicMaterial color={pal.suppressed} transparent opacity={0.3} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Beacon on the affected floor when critical */}
      {security.status === "critical" && (
        <mesh ref={beaconRef} position={[w * 0.35, beaconY, d * 0.35]}>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshStandardMaterial
            color={pal.critical}
            emissive={pal.critical}
            emissiveIntensity={1.2}
          />
        </mesh>
      )}

      {/* Protective shield dome when any host in the building is isolated */}
      {security.hasIsolated && (
        <group>
          <mesh position={[0, 0.15, 0]}>
            <sphereGeometry args={[Math.max(w, d) * 0.58, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial color={pal.critical} wireframe transparent opacity={0.32} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function CrossZoneArc({ fromBuilding, toBuilding, severity, pal, hiddenTab }) {
  const dotRef = useRef();

  const { points, curve } = useMemo(() => {
    const start = new THREE.Vector3(
      fromBuilding.pos[0],
      fromBuilding.floors * FLOOR_HEIGHT + 0.6,
      fromBuilding.pos[1]
    );
    const end = new THREE.Vector3(
      toBuilding.pos[0],
      toBuilding.floors * FLOOR_HEIGHT + 0.6,
      toBuilding.pos[1]
    );
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 5.5;
    const c = new THREE.QuadraticBezierCurve3(start, mid, end);
    return { curve: c, points: c.getPoints(36) };
  }, [fromBuilding, toBuilding]);

  useFrame(({ clock }) => {
    if (!dotRef.current || hiddenTab || document.hidden) return;
    const u = (clock.getElapsedTime() * 0.48) % 1;
    const pt = curve.getPointAt(u);
    dotRef.current.position.copy(pt);
  });

  const color = severity === "critical" ? pal.critical : pal.medium;

  return (
    <group>
      <Line points={points} color={color} lineWidth={2.2} dashed dashScale={2} dashSize={0.6} gapSize={0.35} />
      <mesh ref={dotRef}>
        <sphereGeometry args={[0.24, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function CutawayFloor({
  building,
  floorNum,
  floorRooms,
  floorDevices,
  incidents,
  security,
  pal,
  selectedFloor,
  selectedRoomId,
  selectedDeviceId,
  onSelectFloor,
  onSelectRoom,
  onSelectDevice,
}) {
  const [w, d] = building.size;
  const floorGroupRef = useRef();
  const isFloorSelected = selectedFloor === floorNum;
  const isDimFloor = selectedFloor && !isFloorSelected;
  const hasAffected = security.affectedFloors?.has(floorNum);
  const targetY = (floorNum - 1) * CUTAWAY_STEP + (isFloorSelected ? 0.25 : 0);

  useFrame((_, delta) => {
    if (!floorGroupRef.current) return;
    floorGroupRef.current.position.y = THREE.MathUtils.lerp(
      floorGroupRef.current.position.y,
      targetY,
      Math.min(1, delta * 9)
    );
  });

  const knownRoomIds = new Set(floorRooms.map((r) => r.id));
  const unroomed = floorDevices.filter((dev) => !knownRoomIds.has(dev.room));
  const roomList = [
    ...floorRooms,
    ...(unroomed.length || !floorRooms.length ? [{ id: `__unassigned_${floorNum}`, name: "Open Area" }] : []),
  ];

  const cols = roomList.length;
  const roomW = (w - 0.5) / cols;
  const roomD = d - 0.5;

  return (
    <group ref={floorGroupRef} position={[0, Math.max(0, (floorNum - 1) * 0.4), 0]}>
      <mesh
        position={[0, 0.08, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectFloor(isFloorSelected ? null : floorNum);
        }}
      >
        <boxGeometry args={[w + 0.2, 0.16, d + 0.2]} />
        <meshStandardMaterial
          color={isFloorSelected ? pal.roomActive : pal.floorSlab}
          transparent={isDimFloor}
          opacity={isDimFloor ? 0.35 : 1}
        />
      </mesh>

      <mesh position={[0, 0.52, -d / 2]}>
        <boxGeometry args={[w + 0.2, 0.72, 0.14]} />
        <meshStandardMaterial color={pal.floorWall} transparent={isDimFloor} opacity={isDimFloor ? 0.3 : 1} />
      </mesh>
      <mesh position={[-w / 2, 0.52, 0]}>
        <boxGeometry args={[0.14, 0.72, d + 0.2]} />
        <meshStandardMaterial color={pal.floorWall} transparent={isDimFloor} opacity={isDimFloor ? 0.3 : 1} />
      </mesh>

      {(isFloorSelected || hasAffected) && (
        <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(w, d) * 0.54, Math.max(w, d) * 0.59, 4]} />
          <meshBasicMaterial color={hasAffected ? pal.critical : pal.accent} side={THREE.DoubleSide} />
        </mesh>
      )}

      {roomList.map((room, rIdx) => {
        const rx = -((cols - 1) * roomW) / 2 + rIdx * roomW;
        const isRoomSelected = selectedRoomId === room.id;
        const isDimRoom = selectedRoomId && !isRoomSelected;
        const roomDevices = floorDevices.filter((dev) =>
          room.id.startsWith("__unassigned") ? !knownRoomIds.has(dev.room) : dev.room === room.id
        );

        return (
          <group key={room.id} position={[rx, 0.18, 0]}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectFloor(floorNum);
                if (!room.id.startsWith("__unassigned")) {
                  onSelectRoom(isRoomSelected ? null : room.id);
                }
              }}
            >
              <boxGeometry args={[roomW - 0.18, 0.04, roomD]} />
              <meshStandardMaterial
                color={isRoomSelected ? pal.roomActive : pal.roomPad}
                transparent={isDimFloor || isDimRoom}
                opacity={isDimFloor || isDimRoom ? 0.35 : 1}
              />
            </mesh>

            {rIdx > 0 && (
              <mesh position={[-roomW / 2, 0.32, 0]}>
                <boxGeometry args={[0.08, 0.52, roomD - 0.2]} />
                <meshStandardMaterial color={pal.floorWall} transparent opacity={0.75} />
              </mesh>
            )}

            {roomDevices.map((dev, dIdx) => {
              const perRow = Math.max(1, Math.min(3, Math.ceil(Math.sqrt(roomDevices.length))));
              const col = dIdx % perRow;
              const row = Math.floor(dIdx / perRow);
              const dx = ((col - (perRow - 1) / 2) * (roomW - 0.6)) / Math.max(1, perRow);
              const dz = (row - 0.5) * 0.85;
              const effStatus = getEffectiveDeviceStatus(dev, incidents);
              const isSelectedDev = selectedDeviceId === dev.id;
              const isAffectedDev = security.affectedDeviceIds?.has(dev.id);
              const devColor =
                effStatus === "isolated" || (isAffectedDev && security.status === "critical")
                  ? pal.critical
                  : isAffectedDev
                    ? pal.medium
                    : isSelectedDev
                      ? pal.accent
                      : dev.protected
                        ? pal.accent
                        : pal.ok;
              const isTall = dev.type === "server" || dev.type === "switch" || dev.type === "firewall";

              return (
                <group
                  key={dev.id}
                  position={[dx, isTall ? 0.34 : 0.22, dz]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFloor(floorNum);
                    if (!room.id.startsWith("__unassigned")) onSelectRoom(room.id);
                    onSelectDevice(dev.id);
                  }}
                >
                  <mesh castShadow>
                    {isTall ? (
                      <boxGeometry args={[0.32, 0.62, 0.36]} />
                    ) : (
                      <boxGeometry args={[0.34, 0.32, 0.28]} />
                    )}
                    <meshStandardMaterial
                      color={devColor}
                      emissive={isSelectedDev || isAffectedDev ? devColor : "#000000"}
                      emissiveIntensity={isSelectedDev || isAffectedDev ? 0.6 : 0}
                    />
                  </mesh>
                  {(isSelectedDev || isAffectedDev) && (
                    <Html position={[0, 0.65, 0]} center style={{ pointerEvents: "none" }} zIndexRange={[40, 0]}>
                      <div
                        className="p mono"
                        style={{
                          padding: "2px 6px",
                          fontSize: 10,
                          whiteSpace: "nowrap",
                          borderColor: isAffectedDev ? "var(--c)" : "var(--a)",
                        }}
                      >
                        {dev.label}
                      </div>
                    </Html>
                  )}
                </group>
              );
            })}
          </group>
        );
      })}

      <Html position={[-w / 2 - 0.55, 0.32, 0]} center style={{ pointerEvents: "auto" }} zIndexRange={[20, 0]}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelectFloor(isFloorSelected ? null : floorNum);
          }}
          className="mono"
          style={{
            minHeight: 24,
            padding: "2px 7px",
            fontSize: 10,
            background: isFloorSelected ? "var(--a)" : "var(--p)",
            color: isFloorSelected ? "var(--p)" : "var(--i)",
            borderColor: hasAffected ? "var(--c)" : "var(--l)",
            whiteSpace: "nowrap",
          }}
        >
          {getFloorLabel(building, floorNum).split(" ")[0]}
        </button>
      </Html>
    </group>
  );
}

function BuildingNode({
  building,
  rooms,
  devices,
  incidents,
  security,
  pal,
  dark,
  exam,
  selected,
  hovered,
  faded,
  selectedFloor,
  selectedRoomId,
  selectedDeviceId,
  hiddenTab,
  onHover,
  onSelect,
  onSelectFloor,
  onSelectRoom,
  onSelectDevice,
}) {
  const groupRef = useRef();
  const targetY = hovered && !selected ? 0.28 : 0;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 10)
    );
  });

  const [w, d] = building.size;
  const h = building.floors * FLOOR_HEIGHT;
  const statusColor =
    security.status === "critical"
      ? pal.critical
      : security.status === "medium"
        ? pal.medium
        : security.status === "suppressed"
          ? pal.suppressed
          : null;

  const buildingRooms = rooms.filter((r) => r.building === building.id);
  const buildingDevices = devices.filter((dev) => dev.building === building.id);
  const floors = Array.from({ length: building.floors }, (_, i) => i + 1);

  return (
    <group
      ref={groupRef}
      position={[building.pos[0], 0, building.pos[1]]}
      onPointerOver={(e) => {
        if (selected) return;
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover(building.id);
      }}
      onPointerOut={(e) => {
        if (selected) return;
        e.stopPropagation();
        document.body.style.cursor = "auto";
        onHover(null);
      }}
      onClick={(e) => {
        if (selected) return;
        e.stopPropagation();
        onSelect(building.id);
      }}
    >
      {selected ? (
        <group>
          {floors.map((f) => (
            <CutawayFloor
              key={f}
              building={building}
              floorNum={f}
              floorRooms={buildingRooms.filter((r) => r.floor === f)}
              floorDevices={buildingDevices.filter((dev) => Number(dev.floor) === f)}
              incidents={incidents}
              security={security}
              pal={pal}
              selectedFloor={selectedFloor}
              selectedRoomId={selectedRoomId}
              selectedDeviceId={selectedDeviceId}
              onSelectFloor={onSelectFloor}
              onSelectRoom={onSelectRoom}
              onSelectDevice={onSelectDevice}
            />
          ))}
        </group>
      ) : (
        <BuildingShell building={building} pal={pal} dark={dark} exam={exam} faded={faded} />
      )}

      {(hovered || selected) && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(w, d) * 0.56, Math.max(w, d) * 0.62, 32]} />
          <meshBasicMaterial color={pal.accent} side={THREE.DoubleSide} />
        </mesh>
      )}

      {!faded && (
        <SecurityOverlays
          building={building}
          security={security}
          pal={pal}
          selected={selected}
          hiddenTab={hiddenTab}
        />
      )}

      {!faded && !selected && (
        <Html
          position={[0, h + (building.style === "presidency" ? 2.6 : 1.35), 0]}
          center
          style={{ pointerEvents: "auto" }}
          zIndexRange={[10, 0]}
        >
          <button
            type="button"
            aria-label={`Inspect ${building.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(building.id);
            }}
            className="p"
            style={{
              padding: "3px 7px",
              minHeight: 24,
              display: "flex",
              alignItems: "center",
              gap: 6,
              whiteSpace: "nowrap",
              borderColor: statusColor || "var(--l)",
              fontSize: 11,
              fontWeight: 600,
              color: "var(--i)",
              background: "var(--p)",
            }}
          >
            <span className="mono" style={{ fontSize: 10, color: "var(--a)" }}>
              {building.code}
            </span>
            <span>{building.name.replace("University ", "").replace("Faculty of ", "")}</span>
            {security.hasIsolated && (
              <span className="mono" style={{ fontSize: 10, color: "var(--c)" }}>
                ISOLATED
              </span>
            )}
          </button>
        </Html>
      )}

      {hovered && !selected && (
        <Html position={[0, h + 3.2, 0]} center style={{ pointerEvents: "none" }} zIndexRange={[30, 0]}>
          <div
            className="p"
            style={{
              padding: "8px 10px",
              minWidth: 210,
              fontSize: 12,
              background: "var(--p)",
              borderColor: "var(--a)",
              color: "var(--i)",
            }}
          >
            <div style={{ fontWeight: 600 }}>{building.name}</div>
            <div style={{ color: "var(--d)", marginTop: 2 }}>
              {ZONES[building.zone] || "Perimeter"} · {building.criticality}
            </div>
            <div className="mono" style={{ fontSize: 11, marginTop: 4 }}>
              {security.deviceCount} devices · {building.floors} floors
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function CameraRig({ controlsRef, selectedBuilding, selectedFloor, resetNonce }) {
  const { camera } = useThree();
  const desiredTarget = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const desiredPos = useMemo(() => new THREE.Vector3(38, 30, 38), []);
  const desiredZoom = useRef(18);
  const animating = useRef(false);

  useEffect(() => {
    if (selectedBuilding) {
      const focusY = selectedFloor
        ? (selectedFloor - 1) * CUTAWAY_STEP + 0.5
        : Math.max(1.2, (selectedBuilding.floors * CUTAWAY_STEP) / 2.2);
      desiredTarget.set(selectedBuilding.pos[0], focusY, selectedBuilding.pos[1]);
      desiredPos.set(selectedBuilding.pos[0] + 22, focusY + 18, selectedBuilding.pos[1] + 22);
      desiredZoom.current = selectedFloor ? 34 : 26;
    } else {
      desiredTarget.set(0, 1, 0);
      desiredPos.set(38, 30, 38);
      desiredZoom.current = 18;
    }
    animating.current = true;
  }, [selectedBuilding, selectedFloor, resetNonce, desiredPos, desiredTarget]);

  useFrame((_, delta) => {
    if (!controlsRef.current || !animating.current) return;
    const t = Math.min(1, delta * 5.5);
    controlsRef.current.target.lerp(desiredTarget, t);
    camera.position.lerp(desiredPos, t);
    camera.zoom = THREE.MathUtils.lerp(camera.zoom, desiredZoom.current, t);
    camera.updateProjectionMatrix();
    controlsRef.current.update();

    if (
      controlsRef.current.target.distanceTo(desiredTarget) < 0.05 &&
      camera.position.distanceTo(desiredPos) < 0.1 &&
      Math.abs(camera.zoom - desiredZoom.current) < 0.1
    ) {
      animating.current = false;
    }
  });

  return null;
}

export default function CampusScene({
  catalog,
  devices,
  incidents,
  buildingSecurity,
  dark,
  exam,
  zoneFilter,
  selectedBuildingId,
  selectedFloor,
  selectedRoomId,
  selectedDeviceId,
  hoveredBuildingId,
  onHoverBuilding,
  onSelectBuilding,
  onSelectFloor,
  onSelectRoom,
  onSelectDevice,
  hiddenTab,
  resetNonce,
}) {
  const pal = useMemo(() => getThemePalette(dark), [dark]);
  const controlsRef = useRef();
  const selectedBuilding = catalog.buildings.find((b) => b.id === selectedBuildingId) || null;

  const crossZoneArcs = useMemo(() => {
    const arcs = [];
    for (const b of catalog.buildings) {
      const sec = buildingSecurity[b.id];
      if (!sec?.crossZoneArcs?.length) continue;
      for (const arc of sec.crossZoneArcs) {
        const fromB = catalog.buildings.find((x) => x.id === arc.fromId);
        const toB = catalog.buildings.find((x) => x.id === arc.toId);
        if (fromB && toB) arcs.push({ ...arc, fromB, toB });
      }
    }
    return arcs;
  }, [catalog.buildings, buildingSecurity]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={hiddenTab ? "never" : "always"}
      onPointerMissed={() => onSelectBuilding(null)}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={[pal.bg]} />
      <OrthographicCamera makeDefault position={[38, 30, 38]} zoom={18} near={-100} far={250} />
      <OrbitControls
        ref={controlsRef}
        target={[0, 1, 0]}
        enableDamping
        dampingFactor={0.08}
        minZoom={11}
        maxZoom={52}
        maxPolarAngle={Math.PI / 2.25}
        minPolarAngle={0.28}
      />
      <CameraRig
        controlsRef={controlsRef}
        selectedBuilding={selectedBuilding}
        selectedFloor={selectedFloor}
        resetNonce={resetNonce}
      />

      <ambientLight intensity={dark ? 0.45 : 0.72} />
      <hemisphereLight
        args={[dark ? "#637BA6" : "#FFFFFF", dark ? "#141820" : "#CBD2DC", dark ? 0.4 : 0.5]}
      />
      <directionalLight
        position={[26, 38, 22]}
        intensity={dark ? 0.65 : 1.05}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0005}
      />

      <CampusGround
        districts={catalog.districts}
        pal={pal}
        zoneFilter={zoneFilter}
        dimmedAll={Boolean(selectedBuildingId)}
      />

      <LivingTraffic pal={pal} hiddenTab={hiddenTab} />

      {!selectedBuildingId &&
        crossZoneArcs.map((arc) => (
          <CrossZoneArc
            key={`${arc.incidentId}-${arc.fromId}-${arc.toId}`}
            fromBuilding={arc.fromB}
            toBuilding={arc.toB}
            severity={arc.severity}
            pal={pal}
            hiddenTab={hiddenTab}
          />
        ))}

      {catalog.buildings.map((b) => {
        const matchesZone = zoneFilter === "all" || b.district === zoneFilter;
        const faded = !matchesZone || (Boolean(selectedBuildingId) && selectedBuildingId !== b.id);
        return (
          <BuildingNode
            key={b.id}
            building={b}
            rooms={catalog.rooms}
            devices={devices}
            incidents={incidents}
            security={buildingSecurity[b.id] || { status: "normal", deviceCount: 0 }}
            pal={pal}
            dark={dark}
            exam={exam}
            selected={selectedBuildingId === b.id}
            hovered={hoveredBuildingId === b.id}
            faded={faded}
            selectedFloor={selectedBuildingId === b.id ? selectedFloor : null}
            selectedRoomId={selectedBuildingId === b.id ? selectedRoomId : null}
            selectedDeviceId={selectedBuildingId === b.id ? selectedDeviceId : null}
            hiddenTab={hiddenTab}
            onHover={onHoverBuilding}
            onSelect={onSelectBuilding}
            onSelectFloor={onSelectFloor}
            onSelectRoom={onSelectRoom}
            onSelectDevice={onSelectDevice}
          />
        );
      })}
    </Canvas>
  );
}
