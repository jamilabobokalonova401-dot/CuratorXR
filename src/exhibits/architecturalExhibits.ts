import * as THREE from 'three';

import type {BuiltExhibit, ExhibitUpdateContext} from '../types';
import {
  createGlassFacadeTexture,
  createLimestoneTexture,
  createMarbleTexture,
  createWroughtIronTexture,
} from '../utils/proceduralTextures';

const ARCH_SCALE = 1 / 1000; // 1 model millimeter = 1 real-world meter

function createTracker() {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  return {
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => {
      geometries.push(g);
      return g;
    },
    trackMat: <T extends THREE.Material>(m: T) => {
      materials.push(m);
      return m;
    },
    trackTex: <T extends THREE.Texture>(t: T) => {
      textures.push(t);
      return t;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

function createStrutBetween(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radiusBottom: number,
  radiusTop: number,
  material: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = trackGeo(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, len, 4, 1)
  );
  geo.rotateY(Math.PI / 4);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(p1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildBurjKhalifa(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'BurjKhalifa';

  const glassTex = trackTex(createGlassFacadeTexture(maxAnisotropy));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: glassTex,
      color: 0xb7d9f0,
      roughness: 0.16,
      metalness: 0.72,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );
  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe5ee,
      roughness: 0.25,
      metalness: 0.9,
    })
  );
  const coreConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa3ad,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a3342,
      roughness: 0.6,
      metalness: 0.25,
    })
  );
  const poolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1572a1,
      roughness: 0.12,
      metalness: 0.35,
    })
  );
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3c4,
      emissiveIntensity: 1.5,
      roughness: 0.1,
    })
  );

  // Real height 828 m -> 0.828 m
  const totalH = 828 * ARCH_SCALE; // 0.828 m

  // Downtown Dubai Plaza & Reflecting Fountain Basin
  const plaza = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.12, 0.008, 36)),
    plazaMat
  );
  plaza.position.y = 0.004;
  plaza.receiveShadow = true;
  root.add(plaza);

  const fountainPool = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.068, 0.105, 36)),
    poolMat
  );
  fountainPool.rotation.x = -Math.PI / 2;
  fountainPool.position.y = 0.0085;
  root.add(fountainPool);

  // Central Hexagonal Buttressed Concrete Core (exposed when Y-wings separate)
  const coreH = 585 * ARCH_SCALE;
  const coreMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.022, coreH, 6)),
    coreConcreteMat
  );
  coreMesh.position.y = 0.008 + coreH / 2;
  coreMesh.castShadow = true;
  root.add(coreMesh);

  // 3 Bundled Y-Wings arranged 120° apart with spiraling setback tiers
  const wingAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const wingGroups: THREE.Group[] = [];

  // Spiraling setback heights per wing (in real meters)
  const wingTierHeights: number[][] = [
    [130, 235, 345, 455, 560],
    [155, 270, 385, 495],
    [185, 305, 420, 525],
  ];

  wingAngles.forEach((angle, wingIdx) => {
    const wingGroup = new THREE.Group();
    wingGroup.rotation.y = angle;
    const tiers = wingTierHeights[wingIdx];

    tiers.forEach((hMeters, tierIdx) => {
      const h = hMeters * ARCH_SCALE;
      const radialLen = (0.062 - tierIdx * 0.011) * (1 - wingIdx * 0.04);
      const width = 0.024 - tierIdx * 0.0035;

      // Glass wing blade
      const blade = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(width * 0.52, width * 0.58, h, 12)),
        glassMat
      );
      blade.scale.set(0.85, 1, radialLen / (width * 0.55));
      blade.position.set(0, 0.008 + h / 2, radialLen * 0.55);
      blade.castShadow = true;
      blade.receiveShadow = true;
      wingGroup.add(blade);

      // Titanium vertical spine rib along outer wing edge
      const fin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.003, h + 0.002, 0.004)),
        titaniumMat
      );
      fin.position.set(0, 0.008 + h / 2, radialLen * 1.05);
      wingGroup.add(fin);

      // Setback terrace cap
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(width * 0.54, width * 0.54, 0.003, 12)),
        titaniumMat
      );
      cap.scale.set(0.85, 1, radialLen / (width * 0.55));
      cap.position.set(0, 0.008 + h, radialLen * 0.55);
      wingGroup.add(cap);
    });

    root.add(wingGroup);
    wingGroups.push(wingGroup);
  });

  // Upper Sky-Lobby & Crown Cylinder (560 m -> 700 m)
  const upperGroup = new THREE.Group();
  const upperBaseY = 560 * ARCH_SCALE + 0.008;
  const upperTubeH = 140 * ARCH_SCALE;
  const upperTube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0065, 0.0125, upperTubeH, 16)),
    glassMat
  );
  upperTube.position.y = upperBaseY + upperTubeH / 2;
  upperTube.castShadow = true;
  upperGroup.add(upperTube);

  // Observation ring collar at Level 148 (555 m)
  const skyRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.0145, 0.0018, 8, 24)),
    titaniumMat
  );
  skyRing.rotation.x = Math.PI / 2;
  skyRing.position.y = 555 * ARCH_SCALE + 0.008;
  upperGroup.add(skyRing);

  // Telescoping Spire (700 m -> 828 m)
  const spireStart = upperBaseY + upperTubeH;
  const spireH = totalH - 700 * ARCH_SCALE;
  const spire = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0012, 0.0052, spireH, 12)),
    titaniumMat
  );
  spire.position.y = spireStart + spireH / 2;
  spire.castShadow = true;
  upperGroup.add(spire);

  const beacon = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0038, 12, 12)),
    beaconMat
  );
  beacon.position.y = spireStart + spireH;
  upperGroup.add(beacon);

  root.add(upperGroup);

  let currentExplode = 0;

  return {
    id: 'burj-khalifa',
    root,
    update: ({deltaTime, elapsedTime, explodeAmount}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      wingGroups.forEach((wg, idx) => {
        const angle = wingAngles[idx];
        const radialShift = currentExplode * 0.075;
        wg.position.set(
          Math.sin(angle) * radialShift,
          currentExplode * 0.015 * (idx + 1),
          Math.cos(angle) * radialShift
        );
      });
      upperGroup.position.y = currentExplode * 0.11;
      beaconMat.emissiveIntensity = 1.1 + 0.7 * Math.sin(elapsedTime * 3.2);
    },
    dispose,
  };
}

export function buildEiffelTower(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'EiffelTower';

  const ironTex = trackTex(createWroughtIronTexture(maxAnisotropy));
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a6250,
      map: ironTex,
      roughness: 0.5,
      metalness: 0.8,
    })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x45372e,
      roughness: 0.42,
      metalness: 0.86,
    })
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb9b0a1,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6be63,
      emissive: 0x5c3e08,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.9,
    })
  );

  // Real dimensions at 1:1000
  const baseHalf = (125 * ARCH_SCALE) / 2; // 0.0625 m
  const h1 = 57.6 * ARCH_SCALE; // 0.0576 m
  const w1 = (70.6 * ARCH_SCALE) / 2; // 0.0353 m
  const h2 = 115.7 * ARCH_SCALE; // 0.1157 m
  const w2 = (40.9 * ARCH_SCALE) / 2; // 0.0205 m
  const h3 = 276.1 * ARCH_SCALE; // 0.2761 m
  const w3 = (16.5 * ARCH_SCALE) / 2; // 0.0083 m
  const hTop = 330 * ARCH_SCALE; // 0.3300 m

  const tier0 = new THREE.Group();
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(baseHalf * 2.45, 0.005, baseHalf * 2.45)),
    stoneMat
  );
  plinth.position.y = 0.0025;
  plinth.receiveShadow = true;
  tier0.add(plinth);

  const cornerSigns: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const pierGeo = trackGeo(new THREE.BoxGeometry(0.019, 0.01, 0.019));
  for (const [sx, sz] of cornerSigns) {
    const pier = new THREE.Mesh(pierGeo, stoneMat);
    pier.position.set(sx * baseHalf * 0.88, 0.007, sz * baseHalf * 0.88);
    pier.castShadow = true;
    pier.receiveShadow = true;
    tier0.add(pier);
  }
  root.add(tier0);

  const tier1 = new THREE.Group();
  const midH = h1 * 0.52;
  const midW = THREE.MathUtils.lerp(baseHalf * 0.88, w1 * 0.92, 0.45);
  for (const [sx, sz] of cornerSigns) {
    const p0 = new THREE.Vector3(sx * baseHalf * 0.88, 0.009, sz * baseHalf * 0.88);
    const pMid = new THREE.Vector3(sx * midW, midH, sz * midW);
    const p1 = new THREE.Vector3(sx * w1 * 0.92, h1, sz * w1 * 0.92);
    tier1.add(createStrutBetween(p0, pMid, 0.0095, 0.0072, ironMat, trackGeo));
    tier1.add(createStrutBetween(pMid, p1, 0.0072, 0.0055, ironMat, trackGeo));
  }

  const archRadius = w1 * 0.86;
  const archTubeGeo = trackGeo(
    new THREE.TorusGeometry(archRadius, 0.0022, 6, 20, Math.PI)
  );
  for (let i = 0; i < 4; i++) {
    const arch = new THREE.Mesh(archTubeGeo, darkIronMat);
    const angle = (i * Math.PI) / 2;
    arch.position.set(
      Math.sin(angle) * w1 * 0.92,
      h1 * 0.46,
      Math.cos(angle) * w1 * 0.92
    );
    arch.rotation.y = angle;
    tier1.add(arch);
  }
  root.add(tier1);

  const tier2 = new THREE.Group();
  const deck1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w1 * 2.15, 0.006, w1 * 2.15)),
    darkIronMat
  );
  deck1.position.y = h1;
  deck1.castShadow = true;
  tier2.add(deck1);

  const deck1Gallery = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w1 * 1.85, 0.0045, w1 * 1.85)),
    goldAccentMat
  );
  deck1Gallery.position.y = h1 + 0.005;
  tier2.add(deck1Gallery);

  for (const [sx, sz] of cornerSigns) {
    const p1 = new THREE.Vector3(sx * w1 * 0.88, h1 + 0.005, sz * w1 * 0.88);
    const p2 = new THREE.Vector3(sx * w2 * 0.92, h2, sz * w2 * 0.92);
    tier2.add(createStrutBetween(p1, p2, 0.0055, 0.004, ironMat, trackGeo));
  }
  const midDeckY = (h1 + h2) * 0.5;
  const midRingW = THREE.MathUtils.lerp(w1 * 0.88, w2 * 0.92, 0.5) * 1.9;
  const midRing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(midRingW, 0.0025, midRingW)),
    darkIronMat
  );
  midRing.position.y = midDeckY;
  tier2.add(midRing);
  root.add(tier2);

  const tier3 = new THREE.Group();
  const deck2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w2 * 2.15, 0.0055, w2 * 2.15)),
    darkIronMat
  );
  deck2.position.y = h2;
  deck2.castShadow = true;
  tier3.add(deck2);

  for (const [sx, sz] of cornerSigns) {
    const p2 = new THREE.Vector3(sx * w2 * 0.88, h2 + 0.004, sz * w2 * 0.88);
    const p3 = new THREE.Vector3(sx * w3 * 0.85, h3, sz * w3 * 0.85);
    tier3.add(createStrutBetween(p2, p3, 0.0038, 0.0018, ironMat, trackGeo));
  }

  const upperSpine = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(w3 * 0.72, w2 * 0.62, h3 - h2, 4)),
    ironMat
  );
  upperSpine.rotation.y = Math.PI / 4;
  upperSpine.position.y = (h2 + h3) * 0.5;
  upperSpine.castShadow = true;
  tier3.add(upperSpine);
  root.add(tier3);

  const tier4 = new THREE.Group();
  const deck3 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(w3 * 1.35, w3 * 1.45, 0.007, 8)),
    darkIronMat
  );
  deck3.position.y = h3;
  tier4.add(deck3);

  const lantern = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(w3 * 0.8, w3 * 1.0, 0.012, 8)),
    goldAccentMat
  );
  lantern.position.y = h3 + 0.009;
  tier4.add(lantern);

  const mastHeight = hTop - (h3 + 0.015);
  const mast = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0009, 0.0024, mastHeight, 8)),
    darkIronMat
  );
  mast.position.y = h3 + 0.015 + mastHeight / 2;
  tier4.add(mast);

  const beacon = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0024, 10, 10)),
    goldAccentMat
  );
  beacon.position.y = hTop;
  tier4.add(beacon);
  root.add(tier4);

  let currentExplode = 0;

  return {
    id: 'eiffel-tower',
    root,
    update: ({deltaTime, explodeAmount}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      tier1.position.y = currentExplode * 0.016;
      tier2.position.y = currentExplode * 0.04;
      tier3.position.y = currentExplode * 0.072;
      tier4.position.y = currentExplode * 0.11;
    },
    dispose,
  };
}

function createHalfPyramidGeometry(
  halfBase: number,
  height: number,
  side: -1 | 1
): THREE.BufferGeometry {
  const b = halfBase;
  const h = height;
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    ua: [number, number],
    uc: [number, number],
    ud: [number, number]
  ) => {
    positions.push(...a, ...c, ...d);
    uvs.push(...ua, ...uc, ...ud);
  };

  const p0: [number, number, number] = [0, 0, -b];
  const p1: [number, number, number] = [0, 0, b];
  const p2: [number, number, number] = [side * b, 0, b];
  const p3: [number, number, number] = [side * b, 0, -b];
  const apex: [number, number, number] = [0, h, 0];

  if (side === 1) {
    pushTri(p2, p3, apex, [0, 0], [1, 0], [0.5, 1]);
    pushTri(p1, p2, apex, [0, 0], [0.5, 0], [0, 1]);
    pushTri(p3, p0, apex, [0, 0], [0.5, 0], [0.5, 1]);
    pushTri(p0, p1, apex, [0, 0], [1, 0], [0.5, 1]);
    pushTri(p0, p3, p2, [0, 0], [0.5, 0], [0.5, 1]);
    pushTri(p0, p2, p1, [0, 0], [0.5, 1], [0, 1]);
  } else {
    pushTri(p3, p2, apex, [0, 0], [1, 0], [0.5, 1]);
    pushTri(p0, p3, apex, [0, 0], [0.5, 0], [0, 1]);
    pushTri(p2, p1, apex, [0, 0], [0.5, 0], [0.5, 1]);
    pushTri(p1, p0, apex, [0, 0], [1, 0], [0.5, 1]);
    pushTri(p0, p1, p2, [0, 0], [0, 1], [0.5, 1]);
    pushTri(p0, p2, p3, [0, 0], [0.5, 1], [0.5, 0]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildGreatPyramid(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'GreatPyramidOfGiza';

  const {map: limestoneMap, bumpMap} = createLimestoneTexture(maxAnisotropy);
  trackTex(limestoneMap);
  trackTex(bumpMap);

  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: limestoneMap,
      bumpMap,
      bumpScale: 0.0018,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const cutFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb69567,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const desertSandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4b684,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const electrumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2c95d,
      roughness: 0.2,
      metalness: 0.92,
    })
  );
  const chamberGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xd97706,
      emissiveIntensity: 0.95,
      roughness: 0.35,
      metalness: 0.2,
    })
  );

  // Real dimensions at 1:1000
  const halfBase = (230.3 * ARCH_SCALE) / 2; // 0.1152 m
  const fullHeight = 146.6 * ARCH_SCALE; // 0.1466 m
  const casingHeight = 138.8 * ARCH_SCALE; // 0.1388 m

  const plateau = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(halfBase * 2.55, 0.006, halfBase * 2.55)),
    desertSandMat
  );
  plateau.position.y = 0.003;
  plateau.receiveShadow = true;
  root.add(plateau);

  const temple = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.028, 0.005, 0.038)),
    limestoneMat
  );
  temple.position.set(halfBase + 0.016, 0.007, 0);
  temple.castShadow = true;
  root.add(temple);

  const causeway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, 0.003, 0.009)),
    limestoneMat
  );
  causeway.position.set(halfBase + 0.036, 0.006, 0);
  root.add(causeway);

  const queenBase = 46 * ARCH_SCALE;
  const queenH = 29.5 * ARCH_SCALE;
  const queenGeo = trackGeo(new THREE.ConeGeometry(queenBase * Math.SQRT1_2, queenH, 4));
  queenGeo.rotateY(Math.PI / 4);
  for (let i = 0; i < 2; i++) {
    const qp = new THREE.Mesh(queenGeo, limestoneMat);
    qp.position.set(-halfBase + 0.026 + i * 0.054, 0.006 + queenH / 2, halfBase + 0.026);
    qp.castShadow = true;
    qp.receiveShadow = true;
    root.add(qp);
  }

  const westHalf = new THREE.Mesh(
    trackGeo(createHalfPyramidGeometry(halfBase, casingHeight, -1)),
    limestoneMat
  );
  westHalf.position.y = 0.006;
  westHalf.castShadow = true;
  westHalf.receiveShadow = true;
  root.add(westHalf);

  const eastHalf = new THREE.Mesh(
    trackGeo(createHalfPyramidGeometry(halfBase, casingHeight, 1)),
    limestoneMat
  );
  eastHalf.position.y = 0.006;
  eastHalf.castShadow = true;
  eastHalf.receiveShadow = true;
  root.add(eastHalf);

  const capH = fullHeight - casingHeight + 0.007;
  const capRadius = (capH / fullHeight) * halfBase * Math.SQRT2;
  const capstoneGeo = trackGeo(new THREE.ConeGeometry(capRadius, capH, 4));
  capstoneGeo.rotateY(Math.PI / 4);
  const capstone = new THREE.Mesh(capstoneGeo, electrumMat);
  capstone.position.y = 0.006 + fullHeight - capH / 2;
  capstone.castShadow = true;
  root.add(capstone);

  const interiorCore = new THREE.Group();
  interiorCore.position.y = 0.006;

  const kingsChamber = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.013, 0.009, 0.008)),
    chamberGlowMat
  );
  kingsChamber.position.set(0, casingHeight * 0.34, 0.004);
  interiorCore.add(kingsChamber);

  const queensChamber = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.009, 0.007, 0.007)),
    chamberGlowMat
  );
  queensChamber.position.set(0, casingHeight * 0.18, 0.0);
  interiorCore.add(queensChamber);

  const galleryStart = new THREE.Vector3(0, casingHeight * 0.16, -0.024);
  const galleryEnd = new THREE.Vector3(0, casingHeight * 0.33, 0.001);
  interiorCore.add(
    createStrutBetween(galleryStart, galleryEnd, 0.0032, 0.0032, chamberGlowMat, trackGeo)
  );

  const entryTop = new THREE.Vector3(0, casingHeight * 0.16, -halfBase * 0.82);
  const entryBot = new THREE.Vector3(0, 0.007, 0.0);
  interiorCore.add(
    createStrutBetween(entryTop, entryBot, 0.002, 0.002, cutFaceMat, trackGeo)
  );

  const subChamber = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.005, 0.009)),
    chamberGlowMat
  );
  subChamber.position.set(0, 0.006, 0);
  interiorCore.add(subChamber);

  root.add(interiorCore);

  let currentExplode = 0;

  return {
    id: 'great-pyramid',
    root,
    update: ({deltaTime, explodeAmount}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      westHalf.position.x = -currentExplode * 0.072;
      eastHalf.position.x = currentExplode * 0.072;
      capstone.position.y = 0.006 + fullHeight - capH / 2 + currentExplode * 0.048;
      interiorCore.visible = currentExplode > 0.01;
    },
    dispose,
  };
}

export function buildParthenon(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'TheParthenon';

  const marbleTex = trackTex(createMarbleTexture(maxAnisotropy));
  const marbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: marbleTex,
      color: 0xf4ecdd,
      roughness: 0.48,
      metalness: 0.05,
    })
  );
  const warmMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: marbleTex,
      color: 0xe3d2b6,
      roughness: 0.62,
      metalness: 0.05,
    })
  );
  const terracottaRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb97a56,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const goldAthenaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4c542,
      emissive: 0x6b4b09,
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.92,
    })
  );

  // Real Parthenon dimensions at 1:1000
  const length = 69.5 * ARCH_SCALE; // 0.0695 m
  const width = 30.9 * ARCH_SCALE; // 0.0309 m
  const colHeight = 10.43 * ARCH_SCALE; // 0.01043 m
  const totalHeight = 13.72 * ARCH_SCALE; // 0.01372 m
  const stepH = 0.0007;

  const crepidoma = new THREE.Group();
  for (let s = 0; s < 3; s++) {
    const pad = (2 - s) * 0.0016;
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + pad, stepH, length + pad)),
      warmMarbleMat
    );
    step.position.y = stepH * (s + 0.5);
    step.castShadow = true;
    step.receiveShadow = true;
    crepidoma.add(step);
  }
  root.add(crepidoma);
  const stylobateTop = stepH * 3;

  const cellaGroup = new THREE.Group();
  const cellaW = width * 0.62;
  const cellaL = length * 0.68;
  const wallT = 0.0012;
  const wallGeoSide = trackGeo(new THREE.BoxGeometry(wallT, colHeight, cellaL));
  const wallGeoEnd = trackGeo(new THREE.BoxGeometry(cellaW, colHeight, wallT));

  const leftWall = new THREE.Mesh(wallGeoSide, warmMarbleMat);
  leftWall.position.set(-cellaW / 2, stylobateTop + colHeight / 2, 0);
  const rightWall = new THREE.Mesh(wallGeoSide, warmMarbleMat);
  rightWall.position.set(cellaW / 2, stylobateTop + colHeight / 2, 0);
  const backWall = new THREE.Mesh(wallGeoEnd, warmMarbleMat);
  backWall.position.set(0, stylobateTop + colHeight / 2, -cellaL * 0.25);
  cellaGroup.add(leftWall, rightWall, backWall);

  const statuePedestal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.0034, 0.0018, 0.0034)),
    marbleMat
  );
  statuePedestal.position.set(0, stylobateTop + 0.0009, -cellaL * 0.05);
  const athenaBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.001, 0.0014, colHeight * 0.68, 12)),
    goldAthenaMat
  );
  athenaBody.position.set(0, stylobateTop + 0.0018 + colHeight * 0.34, -cellaL * 0.05);
  const athenaHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.001, 10, 10)),
    goldAthenaMat
  );
  athenaHead.position.set(0, stylobateTop + 0.0018 + colHeight * 0.72, -cellaL * 0.05);
  cellaGroup.add(statuePedestal, athenaBody, athenaHead);
  root.add(cellaGroup);

  const colGeo = trackGeo(
    new THREE.CylinderGeometry(0.0008, 0.001, colHeight, 16)
  );
  const colsX = 8;
  const colsZ = 17;
  const colPositions: Array<[number, number]> = [];
  const marginX = width * 0.44;
  const marginZ = length * 0.455;
  for (let ix = 0; ix < colsX; ix++) {
    const x = THREE.MathUtils.lerp(-marginX, marginX, ix / (colsX - 1));
    for (let iz = 0; iz < colsZ; iz++) {
      if (ix === 0 || ix === colsX - 1 || iz === 0 || iz === colsZ - 1) {
        const z = THREE.MathUtils.lerp(-marginZ, marginZ, iz / (colsZ - 1));
        colPositions.push([x, z]);
      }
    }
  }
  const columnsMesh = new THREE.InstancedMesh(colGeo, marbleMat, colPositions.length);
  const dummy = new THREE.Object3D();
  colPositions.forEach(([x, z], idx) => {
    dummy.position.set(x, stylobateTop + colHeight / 2, z);
    dummy.updateMatrix();
    columnsMesh.setMatrixAt(idx, dummy.matrix);
  });
  columnsMesh.instanceMatrix.needsUpdate = true;
  columnsMesh.computeBoundingSphere();
  columnsMesh.castShadow = true;
  columnsMesh.receiveShadow = true;
  root.add(columnsMesh);

  const entablatureGroup = new THREE.Group();
  const entabH = 0.0016;
  const entabY = stylobateTop + colHeight + entabH / 2;
  const entab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.96, entabH, length * 0.97)),
    marbleMat
  );
  entab.position.y = entabY;
  entab.castShadow = true;
  entablatureGroup.add(entab);
  root.add(entablatureGroup);

  const roofGroup = new THREE.Group();
  const roofPeakH = totalHeight - (stylobateTop + colHeight + entabH);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-width * 0.48, 0);
  pedimentShape.lineTo(width * 0.48, 0);
  pedimentShape.lineTo(0, roofPeakH);
  pedimentShape.closePath();

  const pedGeo = trackGeo(
    new THREE.ExtrudeGeometry(pedimentShape, {
      depth: length * 0.97,
      bevelEnabled: false,
    })
  );
  pedGeo.translate(0, 0, -(length * 0.97) / 2);
  const roofBody = new THREE.Mesh(pedGeo, terracottaRoofMat);
  roofBody.position.y = stylobateTop + colHeight + entabH;
  roofBody.castShadow = true;
  roofGroup.add(roofBody);

  const trimGeo = trackGeo(
    new THREE.ExtrudeGeometry(pedimentShape, {depth: 0.0012, bevelEnabled: false})
  );
  const frontPed = new THREE.Mesh(trimGeo, marbleMat);
  frontPed.position.set(0, stylobateTop + colHeight + entabH, (length * 0.97) / 2);
  const backPed = new THREE.Mesh(trimGeo, marbleMat);
  backPed.position.set(0, stylobateTop + colHeight + entabH, -(length * 0.97) / 2 - 0.0012);
  roofGroup.add(frontPed, backPed);

  root.add(roofGroup);

  let currentExplode = 0;

  return {
    id: 'parthenon',
    root,
    update: ({deltaTime, explodeAmount}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      columnsMesh.position.y = currentExplode * 0.0045;
      entablatureGroup.position.y = currentExplode * 0.012;
      roofGroup.position.y = currentExplode * 0.024;
    },
    dispose,
  };
}
