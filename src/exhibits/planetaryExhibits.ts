import * as THREE from 'three';

import type {BuiltExhibit, ExhibitUpdateContext} from '../types';
import {
  createEarthTextures,
  createJupiterTexture,
  createMarsTexture,
  createMoonTexture,
  createSaturnTextures,
} from '../utils/proceduralTextures';

const PLANET_SCALE = 1 / 200_000_000; // 1 model millimeter = 200 km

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

function createAtmosphereMaterial(
  colorHex: number,
  intensity = 0.75
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(colorHex)},
      uIntensity: {value: intensity},
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), 3.2);
        gl_FragColor = vec4(uColor, fresnel * uIntensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

function buildMuseumStand(
  centerY: number,
  ringRadius: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const stand = new THREE.Group();
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8a464,
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const darkBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c222d,
      roughness: 0.45,
      metalness: 0.5,
    })
  );

  const footRadius = Math.max(ringRadius * 0.62, 0.015);
  const footH = Math.max(centerY * 0.08, 0.004);
  const foot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(footRadius * 0.78, footRadius, footH, 32)),
    darkBaseMat
  );
  foot.position.y = footH / 2;
  foot.castShadow = true;
  foot.receiveShadow = true;
  stand.add(foot);

  const stemH = Math.max(centerY - ringRadius - footH, 0.004);
  const stem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(footRadius * 0.1, footRadius * 0.16, stemH, 16)),
    brassMat
  );
  stem.position.y = footH + stemH / 2;
  stand.add(stem);

  const cradle = new THREE.Mesh(
    trackGeo(
      new THREE.TorusGeometry(
        ringRadius * 1.08,
        Math.max(ringRadius * 0.024, 0.0012),
        10,
        48,
        Math.PI
      )
    ),
    brassMat
  );
  cradle.position.y = centerY;
  cradle.rotation.z = -Math.PI / 2;
  stand.add(cradle);

  return stand;
}

function createRadialRingGeometry(
  innerRadius: number,
  outerRadius: number,
  segments = 96
): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, segments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  const span = outerRadius - innerRadius;
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const r = v3.length();
    const u = span > 0 ? (r - innerRadius) / span : 0;
    uv.setXY(i, u, 0.5);
  }
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function buildJupiterSystem(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'JupiterAndGalileanMoons';

  const R = (142_984_000 * PLANET_SCALE) / 2; // 0.3575 m
  const centerY = R * 1.22;

  root.add(buildMuseumStand(centerY, R * 1.06, trackGeo, trackMat));

  const axialTiltGroup = new THREE.Group();
  axialTiltGroup.position.y = centerY;
  axialTiltGroup.rotation.z = THREE.MathUtils.degToRad(3.13);
  root.add(axialTiltGroup);

  const spinGroup = new THREE.Group();
  axialTiltGroup.add(spinGroup);

  const jupTex = trackTex(createJupiterTexture(maxAnisotropy));
  const jupMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: jupTex,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const oblate = 0.935;
  const westHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 48, 32, 0, Math.PI, 0, Math.PI)),
    jupMat
  );
  westHem.scale.y = oblate;
  const eastHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 48, 32, Math.PI, Math.PI, 0, Math.PI)),
    jupMat
  );
  eastHem.scale.y = oblate;
  westHem.castShadow = true;
  eastHem.castShadow = true;
  spinGroup.add(westHem, eastHem);

  // Subtle warm atmospheric rim
  const atmoMat = trackMat(createAtmosphereMaterial(0xffb878, 0.4));
  const atmoMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 1.045, 36, 24)),
    atmoMat
  );
  atmoMesh.scale.y = oblate;
  axialTiltGroup.add(atmoMesh);

  // Metallic Hydrogen & Dense Rock-Ice Core (revealed in Exploded View)
  const interior = new THREE.Group();
  const metallicHMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7ab3ef,
      emissive: 0x1e40af,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.88,
    })
  );
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xea580c,
      emissiveIntensity: 1.05,
      roughness: 0.28,
    })
  );
  const metallicShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.72, 32, 24, 0, Math.PI, 0, Math.PI)),
    metallicHMat
  );
  metallicShell.scale.y = oblate;
  const coreSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.22, 24, 18)),
    coreMat
  );
  interior.add(metallicShell, coreSphere);
  interior.visible = false;
  spinGroup.add(interior);

  // 4 Galilean Moons (Io, Europa, Ganymede, Callisto)
  const moonDefs = [
    {name: 'Io', radius: R * 0.032, orbit: R * 1.38, speed: 1.1, color: 0xfacc15},
    {name: 'Europa', radius: R * 0.028, orbit: R * 1.62, speed: 0.72, color: 0xe2e8f0},
    {name: 'Ganymede', radius: R * 0.042, orbit: R * 1.9, speed: 0.44, color: 0xa8a29e},
    {name: 'Callisto', radius: R * 0.038, orbit: R * 2.22, speed: 0.24, color: 0x78716c},
  ];
  const trackMatLine = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd9a76a,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  const moonPivots: Array<{pivot: THREE.Group; speed: number}> = [];

  moonDefs.forEach((m, idx) => {
    const ring = new THREE.Mesh(
      trackGeo(
        createRadialRingGeometry(m.orbit - R * 0.008, m.orbit + R * 0.008, 72)
      ),
      trackMatLine
    );
    axialTiltGroup.add(ring);

    const pivot = new THREE.Group();
    pivot.rotation.y = idx * 1.4;
    const moonMat = trackMat(
      new THREE.MeshStandardMaterial({color: m.color, roughness: 0.8})
    );
    const moonMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(m.radius, 16, 12)),
      moonMat
    );
    moonMesh.position.x = m.orbit;
    moonMesh.castShadow = true;
    pivot.add(moonMesh);
    axialTiltGroup.add(pivot);
    moonPivots.push({pivot, speed: m.speed});
  });

  let currentExplode = 0;

  return {
    id: 'jupiter-moons',
    root,
    update: ({deltaTime, explodeAmount, autoRotate}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      const splitOffset = currentExplode * R * 0.72;
      westHem.position.z = splitOffset;
      eastHem.position.z = -splitOffset;
      metallicShell.position.z = -splitOffset * 0.45;
      interior.visible = currentExplode > 0.01;
      atmoMesh.visible = currentExplode < 0.08;

      if (autoRotate) {
        spinGroup.rotation.y += deltaTime * 0.42;
      }
      for (const mp of moonPivots) {
        mp.pivot.rotation.y += deltaTime * mp.speed;
      }
    },
    dispose,
  };
}

export function buildEarthSystem(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'EarthAndMoon';

  const R = (12_742_000 * PLANET_SCALE) / 2; // 0.0319 m
  const centerY = R * 1.48;

  root.add(buildMuseumStand(centerY, R * 1.15, trackGeo, trackMat));

  const axialTiltGroup = new THREE.Group();
  axialTiltGroup.position.y = centerY;
  axialTiltGroup.rotation.z = THREE.MathUtils.degToRad(23.44);
  root.add(axialTiltGroup);

  const spinGroup = new THREE.Group();
  axialTiltGroup.add(spinGroup);

  const {map, roughnessMap, cloudMap, nightMap} =
    createEarthTextures(maxAnisotropy);
  trackTex(map);
  trackTex(roughnessMap);
  trackTex(cloudMap);
  trackTex(nightMap);

  const sunDirUniform = {value: new THREE.Vector3(0.6, 0.7, 0.5).normalize()};

  const surfaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map,
      roughnessMap,
      roughness: 0.9,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  // Inject Day/Night City Lights on the night hemisphere via onBeforeCompile
  surfaceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uNightMap = {value: nightMap};
    shader.uniforms.uSunDir = sunDirUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vEarthWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vEarthWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uNightMap;
        uniform vec3 uSunDir;
        varying vec3 vEarthWorldNormal;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float sunDot = dot(normalize(vEarthWorldNormal), normalize(uSunDir));
        float nightMask = smoothstep(0.15, -0.22, sunDot);
        vec3 cityGlow = texture2D(uNightMap, vMapUv).rgb * 1.65;
        totalEmissiveRadiance += cityGlow * nightMask;`
      );
  };

  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cloudMap,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );

  const westHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 48, 32, 0, Math.PI, 0, Math.PI)),
    surfaceMat
  );
  const eastHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 48, 32, Math.PI, Math.PI, 0, Math.PI)),
    surfaceMat
  );
  westHem.castShadow = true;
  eastHem.castShadow = true;
  spinGroup.add(westHem, eastHem);

  const westCloud = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 1.022, 40, 28, 0, Math.PI, 0, Math.PI)),
    cloudMat
  );
  const eastCloud = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 1.022, 40, 28, Math.PI, Math.PI, 0, Math.PI)),
    cloudMat
  );
  spinGroup.add(westCloud, eastCloud);

  const atmoMat = trackMat(createAtmosphereMaterial(0x4ea8ff, 0.85));
  const atmoMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 1.08, 40, 28)),
    atmoMat
  );
  axialTiltGroup.add(atmoMesh);

  const interior = new THREE.Group();
  const mantleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.65,
      roughness: 0.6,
    })
  );
  const outerCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  const innerCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const mantleLeft = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.85, 32, 24, 0, Math.PI, 0, Math.PI)),
    mantleMat
  );
  const outerCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.54, 28, 20)),
    outerCoreMat
  );
  const innerCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.22, 24, 18)),
    innerCoreMat
  );
  interior.add(mantleLeft, outerCore, innerCore);
  interior.visible = false;
  spinGroup.add(interior);

  const moonR = R * 0.2725;
  const moonOrbitR = R * 2.9;
  const moonTex = trackTex(createMoonTexture(maxAnisotropy));
  const moonMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const orbitRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7aa2d4,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    })
  );
  const moonTrackGroup = new THREE.Group();
  moonTrackGroup.position.y = centerY;
  moonTrackGroup.rotation.z = THREE.MathUtils.degToRad(5.14);
  root.add(moonTrackGroup);

  const orbitRing = new THREE.Mesh(
    trackGeo(
      createRadialRingGeometry(moonOrbitR - R * 0.018, moonOrbitR + R * 0.018, 72)
    ),
    orbitRingMat
  );
  moonTrackGroup.add(orbitRing);

  const moonPivot = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(moonR, 24, 18)),
    moonMat
  );
  moonMesh.position.x = moonOrbitR;
  moonMesh.castShadow = true;
  moonPivot.add(moonMesh);
  moonTrackGroup.add(moonPivot);

  let currentExplode = 0;

  return {
    id: 'earth-moon',
    root,
    update: ({
      deltaTime,
      explodeAmount,
      autoRotate,
      sunDirection,
    }: ExhibitUpdateContext) => {
      if (sunDirection) {
        sunDirUniform.value.copy(sunDirection).normalize();
      }
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      const splitOffset = currentExplode * R * 0.85;
      westHem.position.z = splitOffset;
      westCloud.position.z = splitOffset;
      eastHem.position.z = -splitOffset;
      eastCloud.position.z = -splitOffset;
      mantleLeft.position.z = -splitOffset * 0.45;
      interior.visible = currentExplode > 0.01;
      atmoMesh.visible = currentExplode < 0.08;

      if (autoRotate) {
        spinGroup.rotation.y += deltaTime * 0.25;
        westCloud.rotation.y += deltaTime * 0.06;
        eastCloud.rotation.y += deltaTime * 0.06;
      }
      moonPivot.rotation.y += deltaTime * 0.42;
      moonMesh.rotation.y = -moonPivot.rotation.y;
    },
    dispose,
  };
}

export function buildSaturnSystem(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'SaturnAndRings';

  const R = (120_536_000 * PLANET_SCALE) / 2; // 0.3013 m
  const centerY = R * 1.32;

  root.add(buildMuseumStand(centerY, R * 1.05, trackGeo, trackMat));

  const axialTiltGroup = new THREE.Group();
  axialTiltGroup.position.y = centerY;
  axialTiltGroup.rotation.z = THREE.MathUtils.degToRad(26.73);
  root.add(axialTiltGroup);

  const spinGroup = new THREE.Group();
  axialTiltGroup.add(spinGroup);

  const {map, ringMap} = createSaturnTextures(maxAnisotropy);
  trackTex(map);
  trackTex(ringMap);

  const saturnMat = trackMat(
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const oblate = 0.902;
  const westHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 48, 32, 0, Math.PI, 0, Math.PI)),
    saturnMat
  );
  westHem.scale.y = oblate;
  const eastHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 48, 32, Math.PI, Math.PI, 0, Math.PI)),
    saturnMat
  );
  eastHem.scale.y = oblate;
  westHem.castShadow = true;
  eastHem.castShadow = true;
  spinGroup.add(westHem, eastHem);

  const interior = new THREE.Group();
  const metallicHMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94b8d8,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.85,
    })
  );
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    })
  );
  const metallicShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.62, 32, 24, 0, Math.PI, 0, Math.PI)),
    metallicHMat
  );
  metallicShell.scale.y = oblate;
  const rockyCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.24, 24, 18)),
    coreMat
  );
  interior.add(metallicShell, rockyCore);
  interior.visible = false;
  spinGroup.add(interior);

  const ringGeo = trackGeo(createRadialRingGeometry(R * 1.24, R * 2.34, 112));
  const ringMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: ringMap,
      transparent: true,
      opacity: 0.96,
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const ringsMesh = new THREE.Mesh(ringGeo, ringMat);
  ringsMesh.receiveShadow = true;
  axialTiltGroup.add(ringsMesh);

  const titanPivot = new THREE.Group();
  const titanMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe3a857, roughness: 0.8})
  );
  const titanMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.043, 18, 14)),
    titanMat
  );
  titanMesh.position.x = R * 2.55;
  titanPivot.add(titanMesh);
  axialTiltGroup.add(titanPivot);

  let currentExplode = 0;

  return {
    id: 'saturn-rings',
    root,
    update: ({deltaTime, explodeAmount, autoRotate}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      const splitOffset = currentExplode * R * 0.72;
      westHem.position.z = splitOffset;
      eastHem.position.z = -splitOffset;
      metallicShell.position.z = -splitOffset * 0.45;
      ringsMesh.position.y = currentExplode * R * 0.35;
      interior.visible = currentExplode > 0.01;

      if (autoRotate) {
        spinGroup.rotation.y += deltaTime * 0.32;
      }
      titanPivot.rotation.y += deltaTime * 0.26;
    },
    dispose,
  };
}

export function buildMarsSystem(maxAnisotropy = 4): BuiltExhibit {
  const {trackGeo, trackMat, trackTex, dispose} = createTracker();
  const root = new THREE.Group();
  root.name = 'MarsSystem';

  const R = (6_779_000 * PLANET_SCALE) / 2; // 0.01695 m
  const centerY = R * 1.55;

  root.add(buildMuseumStand(centerY, R * 1.15, trackGeo, trackMat));

  const axialTiltGroup = new THREE.Group();
  axialTiltGroup.position.y = centerY;
  axialTiltGroup.rotation.z = THREE.MathUtils.degToRad(25.19);
  root.add(axialTiltGroup);

  const spinGroup = new THREE.Group();
  axialTiltGroup.add(spinGroup);

  const marsTex = trackTex(createMarsTexture(maxAnisotropy));
  const marsMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: marsTex,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const westHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 44, 30, 0, Math.PI, 0, Math.PI)),
    marsMat
  );
  const eastHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R, 44, 30, Math.PI, Math.PI, 0, Math.PI)),
    marsMat
  );
  westHem.castShadow = true;
  eastHem.castShadow = true;
  spinGroup.add(westHem, eastHem);

  const atmoMat = trackMat(createAtmosphereMaterial(0xe07a4f, 0.55));
  const atmoMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 1.06, 36, 24)),
    atmoMat
  );
  axialTiltGroup.add(atmoMesh);

  const interior = new THREE.Group();
  const mantleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9a3412,
      emissive: 0x431407,
      emissiveIntensity: 0.4,
      roughness: 0.72,
    })
  );
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xc2410c,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.78,
    })
  );
  const mantleHem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.82, 28, 20, 0, Math.PI, 0, Math.PI)),
    mantleMat
  );
  const ironCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(R * 0.48, 24, 18)),
    coreMat
  );
  interior.add(mantleHem, ironCore);
  interior.visible = false;
  spinGroup.add(interior);

  const moonletMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x8c7b70, roughness: 0.94})
  );
  const trackMatLine = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc27b5c,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );

  const phobosTrack = new THREE.Mesh(
    trackGeo(createRadialRingGeometry(R * 1.75 - R * 0.018, R * 1.75 + R * 0.018, 64)),
    trackMatLine
  );
  axialTiltGroup.add(phobosTrack);

  const phobosPivot = new THREE.Group();
  const phobos = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(R * 0.09, 1)),
    moonletMat
  );
  phobos.scale.set(1.3, 0.9, 1.0);
  phobos.position.x = R * 1.75;
  phobosPivot.add(phobos);
  axialTiltGroup.add(phobosPivot);

  const deimosPivot = new THREE.Group();
  const deimos = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(R * 0.06, 1)),
    moonletMat
  );
  deimos.position.x = R * 2.45;
  deimosPivot.add(deimos);
  axialTiltGroup.add(deimosPivot);

  let currentExplode = 0;

  return {
    id: 'mars-system',
    root,
    update: ({deltaTime, explodeAmount, autoRotate}: ExhibitUpdateContext) => {
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeAmount, 8, deltaTime);
      const splitOffset = currentExplode * R * 0.85;
      westHem.position.z = splitOffset;
      eastHem.position.z = -splitOffset;
      mantleHem.position.z = -splitOffset * 0.45;
      interior.visible = currentExplode > 0.01;
      atmoMesh.visible = currentExplode < 0.08;

      if (autoRotate) {
        spinGroup.rotation.y += deltaTime * 0.24;
      }
      phobosPivot.rotation.y += deltaTime * 0.85;
      deimosPivot.rotation.y += deltaTime * 0.34;
    },
    dispose,
  };
}
