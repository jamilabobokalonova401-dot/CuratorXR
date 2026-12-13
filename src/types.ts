import type * as THREE from 'three';

export type ExhibitCategory = 'architecture' | 'planetary';

export type ExhibitId =
  | 'burj-khalifa'
  | 'eiffel-tower'
  | 'great-pyramid'
  | 'parthenon'
  | 'jupiter-moons'
  | 'saturn-rings'
  | 'earth-moon'
  | 'mars-system';

export type ScaleMode = 'gallery-fit' | 'true-ratio';
export type ViewMode = 'single' | 'lineup';

export interface HotspotSpec {
  id: string;
  title: string;
  metric: string;
  detail: string;
  /** Normalized position in the unscaled exhibit root's local coordinates. */
  localPosition: [number, number, number];
}

export interface ExhibitSpec {
  id: ExhibitId;
  category: ExhibitCategory;
  name: string;
  subtitle: string;
  icon: string;
  eraOrType: string;
  locationOrOrbit: string;
  /** Primary real-world dimension in meters (height for landmarks, diameter for planets). */
  realPrimaryMeters: number;
  realPrimaryLabel: string;
  realSecondaryLabel: string;
  compositionLabel: string;
  description: string;
  galleryFitScale: number;
  trueRatioScale: number;
  backdropColor: number;
  hotspots: HotspotSpec[];
}

export interface ExhibitUpdateContext {
  deltaTime: number;
  elapsedTime: number;
  explodeAmount: number;
  autoRotate: boolean;
  sunDirection?: THREE.Vector3;
}

export interface BuiltExhibit {
  id: ExhibitId | 'lineup';
  root: THREE.Group;
  update: (ctx: ExhibitUpdateContext) => void;
  dispose: () => void;
}
