import * as THREE from 'three';

import type {
  BuiltExhibit,
  ExhibitCategory,
  ExhibitId,
  ExhibitUpdateContext,
} from '../types';
import {
  buildBurjKhalifa,
  buildEiffelTower,
  buildGreatPyramid,
  buildParthenon,
} from './architecturalExhibits';
import {
  buildEarthSystem,
  buildJupiterSystem,
  buildMarsSystem,
  buildSaturnSystem,
} from './planetaryExhibits';

export function createExhibit(
  id: ExhibitId,
  maxAnisotropy = 4
): BuiltExhibit {
  switch (id) {
    case 'burj-khalifa':
      return buildBurjKhalifa(maxAnisotropy);
    case 'eiffel-tower':
      return buildEiffelTower(maxAnisotropy);
    case 'great-pyramid':
      return buildGreatPyramid(maxAnisotropy);
    case 'parthenon':
      return buildParthenon(maxAnisotropy);
    case 'jupiter-moons':
      return buildJupiterSystem(maxAnisotropy);
    case 'saturn-rings':
      return buildSaturnSystem(maxAnisotropy);
    case 'earth-moon':
      return buildEarthSystem(maxAnisotropy);
    case 'mars-system':
      return buildMarsSystem(maxAnisotropy);
  }
}

/**
 * Builds a side-by-side True Proportional Scale Comparison stage for an entire wing
 * (all 4 landmarks at 1:1,000 or all 4 planetary systems at 1:200M).
 */
export function buildWingLineup(
  category: ExhibitCategory,
  maxAnisotropy = 4
): BuiltExhibit {
  const root = new THREE.Group();
  root.name =
    category === 'architecture' ? 'LandmarksLineup' : 'CosmosLineup';

  const ids: ExhibitId[] =
    category === 'architecture'
      ? ['burj-khalifa', 'eiffel-tower', 'great-pyramid', 'parthenon']
      : ['jupiter-moons', 'saturn-rings', 'earth-moon', 'mars-system'];

  const built = ids.map((id) => createExhibit(id, maxAnisotropy));

  // Calibrated spacing along X so no silhouettes overlap
  const xOffsets =
    category === 'architecture'
      ? [-0.36, -0.1, 0.16, 0.42]
      : [-0.72, 0.25, 0.88, 1.06];

  const lineupScale = category === 'architecture' ? 0.92 : 0.62;

  built.forEach((item, i) => {
    item.root.position.set(xOffsets[i] * lineupScale, 0.012, 0);
    item.root.scale.setScalar(lineupScale);
    root.add(item.root);
  });

  // Calibrated museum stage plinth beneath the lineup
  const stageW = category === 'architecture' ? 1.02 : 1.38;
  const stageD = category === 'architecture' ? 0.42 : 0.72;
  const stageGeo = new THREE.BoxGeometry(stageW, 0.012, stageD);
  const stageMat = new THREE.MeshStandardMaterial({
    color: 0x161c26,
    roughness: 0.42,
    metalness: 0.55,
  });
  const stage = new THREE.Mesh(stageGeo, stageMat);
  stage.position.set(category === 'architecture' ? 0.02 : 0.14, 0.006, 0);
  stage.receiveShadow = true;
  root.add(stage);

  // Subtle brass edge trim rail on the front of the comparison stage
  const trimGeo = new THREE.BoxGeometry(stageW, 0.004, 0.008);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc8a464,
    roughness: 0.25,
    metalness: 0.9,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.set(stage.position.x, 0.012, stageD / 2 - 0.004);
  root.add(trim);

  return {
    id: 'lineup',
    root,
    update: (ctx: ExhibitUpdateContext) => {
      for (const item of built) {
        item.update(ctx);
      }
    },
    dispose: () => {
      built.forEach((b) => b.dispose());
      stageGeo.dispose();
      stageMat.dispose();
      trimGeo.dispose();
      trimMat.dispose();
    },
  };
}
