import * as THREE from 'three';
import * as xb from 'xrblocks';

import type {HotspotSpec} from './types';

const IDLE_COLOR = new THREE.Color(0x52a8ff);
const HOVER_COLOR = new THREE.Color(0xfbbf24);
const ACTIVE_COLOR = new THREE.Color(0x34d399);

/**
 * Interactive 3D Curator Pin attached to the ModelViewer frame.
 * Clicking, pinching, or touching a pin highlights the architectural or
 * planetary feature and updates the museum spotlight inspector.
 */
export class HotspotPin extends xb.MeshScript<
  THREE.OctahedronGeometry,
  THREE.MeshStandardMaterial
> {
  public hotspot?: HotspotSpec;
  private haloMesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private anchorDot: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private stemLine: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private stemPositions: Float32Array;
  private camWorldPos = new THREE.Vector3();
  private hovered = false;
  private selected = false;
  private pulseTime = 0;
  private onActivate: (hotspot: HotspotSpec) => void;

  constructor(
    index: number,
    onActivate: (hotspot: HotspotSpec) => void
  ) {
    const geo = new THREE.OctahedronGeometry(0.018, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: IDLE_COLOR,
      emissive: IDLE_COLOR,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.6,
    });
    super(geo, mat);
    this.name = `CuratorHotspotPin_${index}`;
    this.onActivate = onActivate;
    this.pulseTime = index * 1.1;

    const haloGeo = new THREE.RingGeometry(0.022, 0.029, 28);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.haloMesh = new THREE.Mesh(haloGeo, haloMat);
    this.haloMesh.xb = {pointerEvents: 'none'};
    this.add(this.haloMesh);

    const dotGeo = new THREE.SphereGeometry(0.0055, 12, 10);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.9,
    });
    this.anchorDot = new THREE.Mesh(dotGeo, dotMat);
    this.anchorDot.xb = {pointerEvents: 'none'};
    this.add(this.anchorDot);

    this.stemPositions = new Float32Array(6);
    const stemGeo = new THREE.BufferGeometry();
    stemGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.stemPositions, 3)
    );
    const stemMat = new THREE.LineBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.72,
    });
    this.stemLine = new THREE.Line(stemGeo, stemMat);
    this.stemLine.xb = {pointerEvents: 'none'};
    this.add(this.stemLine);
  }

  public setHotspot(
    spec: HotspotSpec | undefined,
    pinPosition?: THREE.Vector3,
    anchorPosition?: THREE.Vector3
  ): void {
    this.hotspot = spec;
    this.visible = Boolean(spec);
    if (pinPosition) {
      this.position.copy(pinPosition);
      const localAnchorX = anchorPosition ? anchorPosition.x - pinPosition.x : 0;
      const localAnchorY = anchorPosition ? anchorPosition.y - pinPosition.y : 0;
      const localAnchorZ = anchorPosition ? anchorPosition.z - pinPosition.z : 0;
      const distSq =
        localAnchorX * localAnchorX +
        localAnchorY * localAnchorY +
        localAnchorZ * localAnchorZ;

      this.rotation.set(0, 0, 0);
      if (distSq > 0.0001) {
        this.anchorDot.visible = true;
        this.stemLine.visible = true;
        this.anchorDot.position.set(localAnchorX, localAnchorY, localAnchorZ);
        this.stemPositions[0] = 0;
        this.stemPositions[1] = 0;
        this.stemPositions[2] = 0;
        this.stemPositions[3] = localAnchorX;
        this.stemPositions[4] = localAnchorY;
        this.stemPositions[5] = localAnchorZ;
        const posAttr = this.stemLine.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        posAttr.needsUpdate = true;
        this.stemLine.geometry.computeBoundingSphere();
      } else {
        this.anchorDot.visible = false;
        this.stemLine.visible = false;
      }
    }
    this.setSelected(false);
  }

  public setSelected(selected: boolean): void {
    this.selected = selected;
    this.syncVisualState();
  }

  private syncVisualState(): void {
    if (this.selected) {
      this.material.color.copy(ACTIVE_COLOR);
      this.material.emissive.copy(ACTIVE_COLOR);
      this.material.emissiveIntensity = 1.25;
      this.haloMesh.material.color.copy(ACTIVE_COLOR);
      this.anchorDot.material.color.copy(ACTIVE_COLOR);
      this.stemLine.material.color.copy(ACTIVE_COLOR);
    } else if (this.hovered) {
      this.material.color.copy(HOVER_COLOR);
      this.material.emissive.copy(HOVER_COLOR);
      this.material.emissiveIntensity = 1.2;
      this.haloMesh.material.color.copy(HOVER_COLOR);
      this.anchorDot.material.color.copy(HOVER_COLOR);
      this.stemLine.material.color.copy(HOVER_COLOR);
    } else {
      this.material.color.copy(IDLE_COLOR);
      this.material.emissive.copy(IDLE_COLOR);
      this.material.emissiveIntensity = 0.85;
      this.haloMesh.material.color.setHex(0x93c5fd);
      this.anchorDot.material.color.setHex(0x93c5fd);
      this.stemLine.material.color.setHex(0x93c5fd);
    }
  }

  override onHoverEnter(event: xb.HoverEvent): void {
    this.hovered = true;
    this.syncVisualState();
    event.stopPropagation();
  }

  override onHoverExit(event: xb.HoverEvent): void {
    this.hovered = false;
    this.syncVisualState();
    event.stopPropagation();
  }

  override onObjectSelectStart(event: xb.SelectEvent): void {
    event.stopGlobalPropagation();
    event.stopPropagation();
    if (this.hotspot) {
      this.onActivate(this.hotspot);
    }
  }

  override onObjectTouchStart(event: xb.ObjectTouchStartEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.hotspot) {
      this.onActivate(this.hotspot);
    }
  }

  override update(): void {
    if (!this.visible) return;
    const dt = xb.getDeltaTime();
    this.pulseTime += dt;

    const baseScale = this.selected ? 1.28 : this.hovered ? 1.18 : 1.0;
    const pulse = 1 + 0.14 * Math.sin(this.pulseTime * 3.2);
    this.haloMesh.scale.setScalar(baseScale * pulse);
    if (xb.core.camera) {
      xb.core.camera.getWorldPosition(this.camWorldPos);
      this.haloMesh.lookAt(this.camWorldPos);
    }
  }

  override dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.haloMesh.geometry.dispose();
    this.haloMesh.material.dispose();
    this.anchorDot.geometry.dispose();
    this.anchorDot.material.dispose();
    this.stemLine.geometry.dispose();
    this.stemLine.material.dispose();
    super.dispose();
  }
}
