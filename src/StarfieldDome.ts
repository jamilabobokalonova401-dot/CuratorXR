import * as THREE from 'three';

/**
 * Procedural 2,400-star celestial dome and subtle architectural calibration ring
 * shown when Dark Gallery Backdrop is enabled (non-blocking pointerEvents).
 */
export class StarfieldDome extends THREE.Group {
  private starsPoints: THREE.Points;
  private gridRing: THREE.Mesh;
  private resources: Array<{dispose: () => void}> = [];

  constructor() {
    super();
    this.name = 'MuseumStarfieldDome';
    this.xb = {pointerEvents: 'none'};

    const count = 2400;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();

    let s = 20261212;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0xffffffff;
    };

    for (let i = 0; i < count; i++) {
      const u = rand();
      const v = rand();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 14 + rand() * 8;

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      // Realistic stellar spectral tints (blue-white, warm cream, soft amber)
      const tint = rand();
      if (tint < 0.25) color.setHex(0xb8d4ff);
      else if (tint < 0.75) color.setHex(0xf4f6ff);
      else color.setHex(0xffe1b0);

      const brightness = 0.55 + rand() * 0.45;
      colors[i * 3] = color.r * brightness;
      colors[i * 3 + 1] = color.g * brightness;
      colors[i * 3 + 2] = color.b * brightness;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.starsPoints.xb = {pointerEvents: 'none'};
    this.add(this.starsPoints);

    // Subtle museum floor calibration ring around the gallery center
    const ringGeo = new THREE.RingGeometry(1.18, 1.21, 96);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.gridRing = new THREE.Mesh(ringGeo, ringMat);
    this.gridRing.position.set(0, 0.01, -1.35);
    this.gridRing.xb = {pointerEvents: 'none'};
    this.add(this.gridRing);

    this.resources.push(starGeo, starMat, ringGeo, ringMat);
    this.visible = false;
  }

  public update(deltaTime: number): void {
    if (!this.visible) return;
    this.starsPoints.rotation.y += deltaTime * 0.008;
  }

  public dispose(): void {
    this.resources.forEach((r) => r.dispose());
    this.resources.length = 0;
  }
}
