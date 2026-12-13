import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as xb from 'xrblocks';

import {
  ARCHITECTURE_TRUE_RATIO_DENOMINATOR,
  EXHIBITS,
  PLANETARY_TRUE_RATIO_DENOMINATOR,
  getExhibitById,
} from './data/exhibits';
import {buildWingLineup, createExhibit} from './exhibits/createExhibit';
import {HotspotPin} from './HotspotPin';
import {StarfieldDome} from './StarfieldDome';
import type {
  BuiltExhibit,
  ExhibitCategory,
  ExhibitId,
  ExhibitSpec,
  HotspotSpec,
  ScaleMode,
  ViewMode,
} from './types';
import {MuseumAudio} from './utils/museumAudio';

type WingFilter = 'all' | ExhibitCategory;

const HERO_DEFAULT_POSITION = new THREE.Vector3(0, 0.98, -1.38);
const CATALOG_DEFAULT_POSITION = new THREE.Vector3(-0.76, 1.38, -1.16);
const INSPECTOR_DEFAULT_POSITION = new THREE.Vector3(0.78, 1.38, -1.16);

const ACTIVE_BUTTON_BG = 'rgba(79, 134, 247, 0.9)';
const COMPARE_ACTIVE_BG = 'rgba(16, 185, 129, 0.88)';
const INACTIVE_BUTTON_BG = 'rgba(225, 226, 232, 0.08)';
const MUTED_TEXT_COLOR = '#b3b8c4';
const PANEL_SUBGROUP_BG = 'rgba(225, 226, 232, 0.045)';
const SPOTLIGHT_BG = 'rgba(52, 211, 153, 0.12)';

function formatLargeInteger(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 10_000) {
    return `${Math.round(value / 1_000).toLocaleString('en-US')}k`;
  }
  return Math.round(value).toLocaleString('en-US');
}

function formatRealDistance(meters: number): string {
  if (meters >= 1_000_000) {
    return `${Math.round(meters / 1_000).toLocaleString('en-US')} km`;
  }
  if (meters >= 1_000) {
    return `${(meters / 1_000).toFixed(1)} km`;
  }
  if (meters >= 10) {
    return `${meters.toFixed(1)} m`;
  }
  return `${meters.toFixed(2)} m`;
}

export class GalleryScript extends xb.Script {
  private activeFilter: WingFilter = 'all';
  private activeExhibitId: ExhibitId = 'burj-khalifa';
  private viewMode: ViewMode = 'single';
  private scaleMode: ScaleMode = 'gallery-fit';
  private explodeAmount = 0;
  private lightAngleDeg = 45;
  private autoRotate = true;
  private cosmicBackdrop = false;
  private ambientSound = false;
  private elapsedTime = 0;
  private lastReportedScale = -1;
  private maxAnisotropy = 4;
  private placingSurface = false;

  private activeHotspotId?: string;
  private currentExhibit?: BuiltExhibit;
  private envRenderTarget?: THREE.WebGLRenderTarget;

  private keyLight!: THREE.DirectionalLight;
  private sunDirection = new THREE.Vector3(0.7, 0.45, 0.7).normalize();

  private modelViewer!: xb.ModelViewer;
  private hotspotPins: HotspotPin[] = [];
  private starfieldDome!: StarfieldDome;
  private scaleRulerGroup!: THREE.Group;
  private scaleRulerResources: Array<{dispose: () => void}> = [];
  private audio = new MuseumAudio();

  private catalogCard!: xb.UICard;
  private inspectorCard!: xb.UICard;
  private plaqueCard!: xb.UICard;

  private filterButtons = new Map<WingFilter, xb.UIButton>();
  private exhibitButtons = new Map<ExhibitId, xb.UIButton>();
  private lineupButton!: xb.UIButton;

  private plaqueTitle!: xb.UIText;
  private plaqueScaleText!: xb.UIText;
  private plaqueDimsText!: xb.UIText;

  private inspectorTitle!: xb.UIText;
  private inspectorSubtitle!: xb.UIText;
  private spotlightTitleText!: xb.UIText;
  private inspectorDescText!: xb.UIText;
  private inspectorSpecsText!: xb.UIText;
  private galleryFitBtn!: xb.UIButton;
  private trueRatioBtn!: xb.UIButton;
  private scaleHintText!: xb.UIText;
  private explodeValueText!: xb.UIText;
  private explodeSlider!: xb.UISlider;
  private lightValueText!: xb.UIText;
  private lightSlider!: xb.UISlider;
  private autoRotateToggle!: xb.UIToggle;
  private backdropToggle!: xb.UIToggle;
  private soundToggle!: xb.UIToggle;
  private placeButton!: xb.UIButton;
  private statusText!: xb.UIText;

  init(): void {
    this.setupLightingAndEnvironment();
    this.setupStarfieldDome();
    this.setupModelViewer();
    this.setupScaleRuler();
    this.setupSpatialCards();
    this.loadExhibit(this.activeExhibitId);
  }

  private setupLightingAndEnvironment(): void {
    const hemi = new THREE.HemisphereLight(0xdce8ff, 0x3b342d, 1.85);
    this.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff5e4, 2.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 10;
    this.keyLight.shadow.camera.left = -2;
    this.keyLight.shadow.camera.right = 2;
    this.keyLight.shadow.camera.top = 2;
    this.keyLight.shadow.camera.bottom = -2;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.add(this.keyLight);
    this.updateKeyLightPosition();

    const rimLight = new THREE.DirectionalLight(0x8bb8ff, 0.85);
    rimLight.position.set(-2.2, 1.8, -2.5);
    this.add(rimLight);

    const renderer = xb.core.renderer;
    if (renderer && renderer instanceof THREE.WebGLRenderer) {
      this.maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
      xb.scene.environment = this.envRenderTarget.texture;
      roomEnv.dispose();
      pmrem.dispose();
    }
  }

  private updateKeyLightPosition(): void {
    const rad = THREE.MathUtils.degToRad(this.lightAngleDeg);
    const radius = 3.2;
    const x = Math.sin(rad) * radius;
    const z = Math.cos(rad) * radius;
    const y = 2.6;
    this.keyLight.position.set(x, y, z);
    this.sunDirection.set(x, y * 0.5, z).normalize();
  }

  private setupStarfieldDome(): void {
    this.starfieldDome = new StarfieldDome();
    this.add(this.starfieldDome);
  }

  private setupModelViewer(): void {
    this.modelViewer = new xb.ModelViewer({
      origin: 'bottom-center',
      castShadow: true,
      receiveShadow: true,
      platformMargin: 0.14,
      manipulation: {
        actions: {
          translate: {
            minDistance: 0.65,
            maxDistance: 4.5,
            raySmoothing: true,
            pushPull: true,
          },
          rotate: {axis: 'y', space: 'world'},
          scale: {minScale: 0.25, maxScale: 3.8},
        },
        handle: {action: xb.ManipulationAction.Rotate},
      },
    });
    this.modelViewer.position.copy(HERO_DEFAULT_POSITION);
    this.add(this.modelViewer);

    // Pre-register 3 reusable interactive Curator Hotspot Pins on the ModelViewer
    for (let i = 0; i < 3; i++) {
      const pin = new HotspotPin(i, (hotspot) => this.selectHotspot(hotspot));
      pin.visible = false;
      this.modelViewer.add(pin);
      this.hotspotPins.push(pin);
    }
  }

  private setupScaleRuler(): void {
    this.scaleRulerGroup = new THREE.Group();
    this.scaleRulerGroup.name = 'ScaleCalibrationRuler';
    this.scaleRulerGroup.xb = {pointerEvents: 'none'};

    const barGeo = new THREE.BoxGeometry(0.1, 0.0035, 0.006);
    const barMat = new THREE.MeshStandardMaterial({
      color: 0x6ba6ff,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.7,
    });
    const tickGeo = new THREE.BoxGeometry(0.002, 0.011, 0.008);
    const tickMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.8,
    });

    this.scaleRulerResources.push(barGeo, barMat, tickGeo, tickMat);

    const bar = new THREE.Mesh(barGeo, barMat);
    this.scaleRulerGroup.add(bar);

    for (let i = 0; i <= 2; i++) {
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.position.x = -0.05 + i * 0.05;
      tick.position.y = 0.003;
      this.scaleRulerGroup.add(tick);
    }

    this.scaleRulerGroup.add(
      new xb.FollowObject({
        target: this.modelViewer,
        mode: 'position',
        positionOffset: new THREE.Vector3(0, -0.045, 0.28),
      }),
      new xb.FaceCamera({mode: 'cylindrical', smoothing: 0.15})
    );
    this.add(this.scaleRulerGroup);
  }

  private setupSpatialCards(): void {
    // 1. Left Card: Museum Wing & Exhibit Catalog
    const filterAllBtn = new xb.UIButton({
      label: 'All (8)',
      ariaLabel: 'Show all 8 exhibits',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13},
      onClick: () => this.setWingFilter('all'),
    });
    const filterArchBtn = new xb.UIButton({
      label: 'Landmarks',
      ariaLabel: 'Show architectural landmarks',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13},
      onClick: () => this.setWingFilter('architecture'),
    });
    const filterPlanetBtn = new xb.UIButton({
      label: 'Cosmos',
      ariaLabel: 'Show planetary systems',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13},
      onClick: () => this.setWingFilter('planetary'),
    });
    this.filterButtons.set('all', filterAllBtn);
    this.filterButtons.set('architecture', filterArchBtn);
    this.filterButtons.set('planetary', filterPlanetBtn);

    const exhibitListChildren: xb.UIButton[] = EXHIBITS.map((spec) => {
      const btn = new xb.UIButton({
        label: spec.name,
        icon: spec.icon,
        ariaLabel: `Inspect ${spec.name}`,
        style: {
          width: '100%',
          justifyContent: 'flex-start',
          fontSize: 14,
        },
        onClick: () => this.loadExhibit(spec.id),
      });
      this.exhibitButtons.set(spec.id, btn);
      return btn;
    });

    const exhibitScroll = new xb.UIScrollView({
      ariaLabel: 'Museum exhibit list',
      style: {width: '100%', height: 276, gap: 6},
      children: exhibitListChildren,
    });

    this.lineupButton = new xb.UIButton({
      label: 'Compare Wing Lineup',
      icon: 'view_column',
      ariaLabel: 'Compare all exhibits in current wing side-by-side at true scale',
      style: {width: '100%', fontSize: 14},
      onClick: () => this.toggleLineupMode(),
    });

    this.catalogCard = new xb.UICard({
      size: {width: 0.46, height: 'auto'},
      manipulation: true,
      edge: true,
      style: {flexDirection: 'column', gap: 10, padding: 16},
      children: [
        new xb.UIPanel({
          style: {
            width: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          },
          children: [
            new xb.UIIcon({
              icon: 'museum',
              style: {width: 28, height: 28, color: '#8ab4f8'},
            }),
            new xb.UIPanel({
              style: {flexDirection: 'column', gap: 2, flexGrow: 1},
              children: [
                new xb.UIText({
                  text: 'CURATOR XR',
                  style: {fontSize: 20, fontWeight: 'bold', color: '#f1f3f4'},
                }),
                new xb.UIText({
                  text: '8 Scale-Accurate Wonders',
                  style: {fontSize: 13, color: MUTED_TEXT_COLOR},
                }),
              ],
            }),
          ],
        }),
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'row', gap: 6},
          children: [filterAllBtn, filterArchBtn, filterPlanetBtn],
        }),
        exhibitScroll,
        this.lineupButton,
        new xb.UIText({
          text: 'Tap glowing pins on any model • Drag tray to move',
          style: {
            fontSize: 12,
            lineHeight: 1.3,
            textAlign: 'center',
            color: MUTED_TEXT_COLOR,
          },
        }),
      ],
    });
    this.catalogCard.name = 'Museum Catalog Card';
    this.catalogCard.position.copy(CATALOG_DEFAULT_POSITION);
    this.catalogCard.rotation.y = 0.28;
    this.add(this.catalogCard);

    // 2. Center Plaque Card (tracks ModelViewer)
    this.plaqueTitle = new xb.UIText({
      text: 'Burj Khalifa',
      pointerEvents: 'none',
      style: {
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#ffffff',
      },
    });
    this.plaqueScaleText = new xb.UIText({
      text: 'Scale 1 : 1,087  •  10 cm bar = 108.7 m',
      pointerEvents: 'none',
      style: {
        fontSize: 14,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#8ab4f8',
      },
    });
    this.plaqueDimsText = new xb.UIText({
      text: 'Height: 828 m (163 Floors)',
      pointerEvents: 'none',
      style: {
        fontSize: 13,
        textAlign: 'center',
        color: '#d2d6df',
      },
    });

    this.plaqueCard = new xb.UICard({
      size: {width: 0.6, height: 'auto'},
      pointerEvents: 'none',
      style: {
        flexDirection: 'column',
        gap: 4,
        padding: 12,
        borderRadius: 16,
      },
      children: [this.plaqueTitle, this.plaqueScaleText, this.plaqueDimsText],
    });
    this.plaqueCard.name = 'Exhibit Scale Plaque';
    this.plaqueCard.add(
      new xb.FollowObject({
        target: this.modelViewer,
        mode: 'position',
        positionOffset: new THREE.Vector3(0, -0.175, 0.29),
      }),
      new xb.FaceCamera({mode: 'capsule', smoothing: 0.15})
    );
    this.add(this.plaqueCard);

    // 3. Right Card: Curator Inspector, Hotspot Spotlight & Controls
    this.inspectorTitle = new xb.UIText({
      text: 'Burj Khalifa',
      style: {fontSize: 21, fontWeight: 'bold', color: '#f1f3f4'},
    });
    this.inspectorSubtitle = new xb.UIText({
      text: '',
      style: {fontSize: 13, color: '#8ab4f8'},
    });
    this.spotlightTitleText = new xb.UIText({
      text: 'CURATOR OVERVIEW',
      style: {fontSize: 12, fontWeight: 'bold', color: '#34d399'},
    });
    this.inspectorDescText = new xb.UIText({
      text: '',
      style: {fontSize: 13.5, lineHeight: 1.38, color: '#e8ecf4'},
    });
    this.inspectorSpecsText = new xb.UIText({
      text: '',
      style: {
        fontSize: 12.5,
        lineHeight: 1.38,
        whiteSpace: 'pre-line',
        color: '#b8c0ce',
      },
    });

    this.galleryFitBtn = new xb.UIButton({
      label: 'Gallery Fit',
      ariaLabel: 'Normalize exhibit size for tabletop inspection',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13.5},
      onClick: () => this.setScaleMode('gallery-fit'),
    });
    this.trueRatioBtn = new xb.UIButton({
      label: 'True Wing Ratio',
      ariaLabel: 'View exact proportional scale across wing exhibits',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13.5},
      onClick: () => this.setScaleMode('true-ratio'),
    });
    this.scaleHintText = new xb.UIText({
      text: 'Gallery Fit: Sized comfortably for close detail.',
      style: {fontSize: 12, color: MUTED_TEXT_COLOR},
    });

    this.explodeValueText = new xb.UIText({
      text: '0%',
      style: {fontSize: 13.5, fontWeight: 'bold', color: '#f1f3f4'},
    });
    this.explodeSlider = new xb.UISlider({
      ariaLabel: 'Exploded cutaway view',
      min: 0,
      max: 100,
      step: 5,
      value: 0,
      style: {width: '100%', height: 24},
      onInput: (value) => {
        this.explodeAmount = value / 100;
        this.explodeValueText.text = `${Math.round(value)}%`;
      },
    });

    this.lightValueText = new xb.UIText({
      text: '45°',
      style: {fontSize: 13.5, fontWeight: 'bold', color: '#f1f3f4'},
    });
    this.lightSlider = new xb.UISlider({
      ariaLabel: 'Solar and studio key light angle',
      min: 0,
      max: 360,
      step: 5,
      value: 45,
      style: {width: '100%', height: 24},
      onInput: (value) => {
        this.lightAngleDeg = value;
        this.lightValueText.text = `${Math.round(value)}°`;
        this.updateKeyLightPosition();
      },
    });

    this.autoRotateToggle = new xb.UIToggle({
      ariaLabel: 'Toggle planetary spin',
      checked: this.autoRotate,
      onChange: (checked) => {
        this.autoRotate = checked;
      },
    });

    this.backdropToggle = new xb.UIToggle({
      ariaLabel: 'Toggle dark gallery and starfield backdrop',
      checked: this.cosmicBackdrop,
      onChange: (checked) => this.setCosmicBackdrop(checked),
    });

    this.soundToggle = new xb.UIToggle({
      ariaLabel: 'Toggle museum ambient soundscape',
      checked: this.ambientSound,
      onChange: (checked) => {
        this.ambientSound = checked;
        this.audio.setAmbience(checked);
      },
    });

    this.placeButton = new xb.UIButton({
      label: 'Place on Surface',
      icon: 'table_restaurant',
      ariaLabel: 'Place exhibit on detected horizontal surface',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13.5},
      onClick: () => void this.placeOnRoomSurface(),
    });
    const resetBtn = new xb.UIButton({
      label: 'Reset Pose',
      icon: 'restart_alt',
      ariaLabel: 'Reset exhibit position and scale',
      style: {flexGrow: 1, flexBasis: 0, fontSize: 13.5},
      onClick: () => this.resetExhibitPose(),
    });

    this.statusText = new xb.UIText({
      text: 'Tap a glowing pin on the model to inspect engineering details.',
      style: {
        fontSize: 12,
        textAlign: 'center',
        color: MUTED_TEXT_COLOR,
      },
    });

    this.inspectorCard = new xb.UICard({
      size: {width: 0.54, height: 'auto'},
      manipulation: true,
      edge: true,
      style: {flexDirection: 'column', gap: 10, padding: 16},
      children: [
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'column', gap: 2},
          children: [this.inspectorTitle, this.inspectorSubtitle],
        }),
        new xb.UIPanel({
          style: {
            width: '100%',
            flexDirection: 'column',
            gap: 6,
            padding: 10,
            borderRadius: 12,
            backgroundColor: SPOTLIGHT_BG,
          },
          children: [
            this.spotlightTitleText,
            this.inspectorDescText,
            this.inspectorSpecsText,
          ],
        }),
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'column', gap: 5},
          children: [
            new xb.UIPanel({
              style: {width: '100%', flexDirection: 'row', gap: 8},
              children: [this.galleryFitBtn, this.trueRatioBtn],
            }),
            this.scaleHintText,
          ],
        }),
        new xb.UIPanel({
          style: {
            width: '100%',
            flexDirection: 'column',
            gap: 6,
            padding: 10,
            borderRadius: 12,
            backgroundColor: PANEL_SUBGROUP_BG,
          },
          children: [
            new xb.UIPanel({
              style: {
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
              children: [
                new xb.UIText({
                  text: 'Cutaway / Exploded View',
                  style: {fontSize: 13.5, color: '#f1f3f4'},
                }),
                this.explodeValueText,
              ],
            }),
            this.explodeSlider,
            new xb.UIPanel({
              style: {
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
              children: [
                new xb.UIText({
                  text: 'Solar / Studio Light Angle',
                  style: {fontSize: 13.5, color: '#f1f3f4'},
                }),
                this.lightValueText,
              ],
            }),
            this.lightSlider,
            new xb.UIPanel({
              style: {
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
              children: [
                new xb.UIText({
                  text: 'Planetary Spin',
                  style: {fontSize: 13.5, color: '#f1f3f4'},
                }),
                this.autoRotateToggle,
              ],
            }),
            new xb.UIPanel({
              style: {
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
              children: [
                new xb.UIText({
                  text: 'Dark Gallery & Stars',
                  style: {fontSize: 13.5, color: '#f1f3f4'},
                }),
                this.backdropToggle,
              ],
            }),
            new xb.UIPanel({
              style: {
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
              children: [
                new xb.UIText({
                  text: 'Museum Soundscape',
                  style: {fontSize: 13.5, color: '#f1f3f4'},
                }),
                this.soundToggle,
              ],
            }),
          ],
        }),
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'row', gap: 8},
          children: [this.placeButton, resetBtn],
        }),
        this.statusText,
        new xb.UIExitButton(),
      ],
    });
    this.inspectorCard.name = 'Museum Inspector Card';
    this.inspectorCard.position.copy(INSPECTOR_DEFAULT_POSITION);
    this.inspectorCard.rotation.y = -0.28;
    this.add(this.inspectorCard);

    this.syncFilterUI();
    this.syncScaleButtonsUI();
  }

  private setWingFilter(filter: WingFilter): void {
    this.activeFilter = filter;
    this.audio.playSelectChime(1.1);
    this.syncFilterUI();

    const activeSpec = getExhibitById(this.activeExhibitId);
    if (filter !== 'all' && activeSpec.category !== filter) {
      const firstMatch = EXHIBITS.find((e) => e.category === filter);
      if (firstMatch) {
        if (this.viewMode === 'lineup') {
          this.activeExhibitId = firstMatch.id;
          this.loadWingLineup(firstMatch.category);
        } else {
          this.loadExhibit(firstMatch.id);
        }
      }
    } else if (this.viewMode === 'lineup') {
      this.loadWingLineup(activeSpec.category);
    }
  }

  private syncFilterUI(): void {
    for (const [filter, btn] of this.filterButtons.entries()) {
      const selected = filter === this.activeFilter;
      btn.style.backgroundColor = selected
        ? ACTIVE_BUTTON_BG
        : INACTIVE_BUTTON_BG;
    }

    for (const spec of EXHIBITS) {
      const btn = this.exhibitButtons.get(spec.id);
      if (!btn) continue;
      btn.visible =
        this.activeFilter === 'all' || spec.category === this.activeFilter;
      btn.style.backgroundColor =
        this.viewMode === 'single' && spec.id === this.activeExhibitId
          ? ACTIVE_BUTTON_BG
          : INACTIVE_BUTTON_BG;
    }

    this.lineupButton.style.backgroundColor =
      this.viewMode === 'lineup' ? COMPARE_ACTIVE_BG : INACTIVE_BUTTON_BG;
    this.lineupButton.label =
      this.viewMode === 'lineup' ? 'Exit Wing Lineup' : 'Compare Wing Lineup';
  }

  private toggleLineupMode(): void {
    if (this.viewMode === 'lineup') {
      this.loadExhibit(this.activeExhibitId);
    } else {
      const spec = getExhibitById(this.activeExhibitId);
      this.loadWingLineup(spec.category);
    }
  }

  private loadWingLineup(category: ExhibitCategory): void {
    this.viewMode = 'lineup';
    this.activeHotspotId = undefined;
    this.audio.playScaleSnap(true);

    this.currentExhibit?.dispose();
    this.currentExhibit = buildWingLineup(category, this.maxAnisotropy);
    this.currentExhibit.root.position.set(0, 0, 0);
    this.currentExhibit.root.rotation.set(0, 0, 0);
    this.currentExhibit.root.scale.setScalar(1);
    this.modelViewer.scale.setScalar(1);
    this.modelViewer.setContent(this.currentExhibit.root);

    // Hide single-exhibit hotspot pins in lineup mode
    this.hotspotPins.forEach((pin) => pin.setHotspot(undefined));

    const isArch = category === 'architecture';
    this.inspectorTitle.text = isArch
      ? 'Landmarks Wing Lineup'
      : 'Cosmos Wing Lineup';
    this.inspectorSubtitle.text = isArch
      ? 'Side-by-Side True Scale • 1 : 1,087'
      : 'Side-by-Side True Scale • 1 : 322M';
    this.spotlightTitleText.text = 'PROPORTIONAL COMPARISON STAGE';
    this.inspectorDescText.text = isArch
      ? 'Burj Khalifa (828 m), Eiffel Tower (330 m), Great Pyramid (146.6 m), and The Parthenon (69.5 m) standing side-by-side at exact relative scale.'
      : 'Jupiter (142,984 km), Saturn (120,536 km), Earth (12,742 km), and Mars (6,779 km) rendered together at exact proportional planetary scale.';
    this.inspectorSpecsText.text = isArch
      ? 'Left to Right: Burj Khalifa → Eiffel → Giza → Parthenon'
      : 'Left to Right: Jupiter → Saturn → Earth → Mars';

    this.plaqueTitle.text = this.inspectorTitle.text;
    this.plaqueDimsText.text = this.inspectorSpecsText.text;

    if (this.cosmicBackdrop && xb.core.transition) {
      xb.core.transition.toVR({
        color: isArch ? 0x0a111f : 0x050814,
        targetAlpha: 0.94,
      });
    }

    this.lastReportedScale = -1;
    this.updateScaleReadout();
    this.syncFilterUI();
    this.syncScaleButtonsUI();
    this.statusText.text =
      'Comparing all 4 exhibits side-by-side at true wing proportions.';
  }

  private loadExhibit(id: ExhibitId): void {
    this.viewMode = 'single';
    this.activeExhibitId = id;
    this.activeHotspotId = undefined;
    const spec = getExhibitById(id);

    this.audio.playSelectChime(spec.category === 'architecture' ? 1.0 : 0.85);

    this.currentExhibit?.dispose();
    this.currentExhibit = createExhibit(id, this.maxAnisotropy);
    this.applyExhibitContentWithScale(spec);

    this.inspectorTitle.text = spec.name;
    this.inspectorSubtitle.text = `${spec.eraOrType}  •  ${spec.locationOrOrbit}`;
    this.spotlightTitleText.text = 'CURATOR OVERVIEW (TAP PINS ON MODEL)';
    this.inspectorDescText.text = spec.description;
    this.inspectorSpecsText.text = `${spec.realPrimaryLabel}\n${spec.realSecondaryLabel}\n${spec.compositionLabel}`;

    this.plaqueTitle.text = spec.name;
    this.plaqueDimsText.text = `${spec.realPrimaryLabel}  •  ${spec.realSecondaryLabel}`;

    if (this.cosmicBackdrop && xb.core.transition) {
      xb.core.transition.toVR({color: spec.backdropColor, targetAlpha: 0.94});
    }

    this.lastReportedScale = -1;
    this.updateScaleReadout();
    this.syncFilterUI();
    this.syncScaleButtonsUI();
    this.statusText.text = `Viewing ${spec.name}. Click glowing 3D pins for details.`;
  }

  private applyExhibitContentWithScale(spec: ExhibitSpec): void {
    if (!this.currentExhibit) return;
    const scaleFactor =
      this.scaleMode === 'gallery-fit'
        ? spec.galleryFitScale
        : spec.trueRatioScale;
    this.currentExhibit.root.position.set(0, 0, 0);
    this.currentExhibit.root.rotation.set(0, 0, 0);
    this.currentExhibit.root.scale.setScalar(scaleFactor);
    this.modelViewer.scale.setScalar(1);
    this.modelViewer.setContent(this.currentExhibit.root);
    this.syncHotspotPositions(spec, scaleFactor);
  }

  private syncHotspotPositions(spec: ExhibitSpec, scaleFactor: number): void {
    if (!this.currentExhibit || this.viewMode !== 'single') {
      this.hotspotPins.forEach((pin) => pin.setHotspot(undefined));
      return;
    }

    const rootOffset = this.currentExhibit.root.position;
    const bounds = this.modelViewer.boundingBox;
    const boundsSize = bounds.getSize(new THREE.Vector3());
    const boundsCenter = bounds.getCenter(new THREE.Vector3());
    const halfX = 0.5 * boundsSize.x;
    const halfZ = 0.5 * boundsSize.z;
    const shortRadius = Math.min(halfX, halfZ);
    const maxRadius = shortRadius * 2;
    const hitPadding = THREE.MathUtils.clamp(shortRadius * 0.2, 0.01, 0.05);
    const rx = Math.max(Math.min(halfX, maxRadius) + hitPadding, 0.02);
    const rz = Math.max(Math.min(halfZ, maxRadius) + hitPadding, 0.02);

    this.hotspotPins.forEach((pin, idx) => {
      const hs = spec.hotspots[idx];
      if (!hs) {
        pin.setHotspot(undefined);
        return;
      }

      const anchor = new THREE.Vector3(
        hs.localPosition[0] * scaleFactor + rootOffset.x,
        hs.localPosition[1] * scaleFactor + rootOffset.y,
        hs.localPosition[2] * scaleFactor + rootOffset.z
      );
      const pinPos = anchor.clone();

      // Ensure the interactive pin sits cleanly outside ModelViewer's RotationHitSurface
      // so raycasts always hit the HotspotPin first while keeping a callout stem to the feature.
      const dx = anchor.x - boundsCenter.x;
      const dz = anchor.z - boundsCenter.z;
      const radialLen = Math.hypot(dx, dz);

      if (anchor.y >= bounds.max.y - 0.022 && radialLen < rx * 0.45) {
        pinPos.y = Math.max(anchor.y + 0.025, bounds.max.y + 0.036);
        pinPos.z += 0.02;
      } else {
        const dirX = radialLen > 0.004 ? dx / radialLen : 0.35;
        const dirZ = radialLen > 0.004 ? dz / radialLen : 0.94;
        const denom = Math.hypot(dirX / rx, dirZ / rz);
        const wallDist = denom > 0 ? 1 / denom : rx;
        const minClearDist = wallDist + 0.038;
        if (radialLen < minClearDist) {
          pinPos.x = boundsCenter.x + dirX * minClearDist;
          pinPos.z = boundsCenter.z + dirZ * minClearDist;
        }
      }

      pin.setHotspot(hs, pinPos, anchor);
      pin.setSelected(hs.id === this.activeHotspotId);
    });
  }

  private selectHotspot(hotspot: HotspotSpec): void {
    this.activeHotspotId = hotspot.id;
    this.audio.playPinChime();

    this.hotspotPins.forEach((pin) => {
      pin.setSelected(pin.hotspot?.id === hotspot.id);
    });

    this.spotlightTitleText.text = `PIN: ${hotspot.title.toUpperCase()} (${hotspot.metric})`;
    this.inspectorDescText.text = hotspot.detail;
    this.statusText.text = `Inspecting pin: ${hotspot.title}`;
  }

  private setScaleMode(mode: ScaleMode): void {
    if (this.viewMode === 'lineup') {
      this.loadExhibit(this.activeExhibitId);
    }
    if (this.scaleMode === mode) return;
    this.scaleMode = mode;
    this.audio.playScaleSnap(mode === 'true-ratio');

    const spec = getExhibitById(this.activeExhibitId);
    this.applyExhibitContentWithScale(spec);
    this.syncScaleButtonsUI();
    this.lastReportedScale = -1;
    this.updateScaleReadout();
  }

  private syncScaleButtonsUI(): void {
    const isLineup = this.viewMode === 'lineup';
    const isFit = !isLineup && this.scaleMode === 'gallery-fit';
    this.galleryFitBtn.style.backgroundColor = isFit
      ? ACTIVE_BUTTON_BG
      : INACTIVE_BUTTON_BG;
    this.trueRatioBtn.style.backgroundColor =
      !isLineup && !isFit ? ACTIVE_BUTTON_BG : INACTIVE_BUTTON_BG;

    const spec = getExhibitById(this.activeExhibitId);
    if (isLineup) {
      this.scaleHintText.text =
        spec.category === 'architecture'
          ? 'Lineup active: 4 landmarks sharing exact proportional scale.'
          : 'Lineup active: 4 planets sharing exact proportional scale.';
    } else if (isFit) {
      this.scaleHintText.text = 'Gallery Fit: Sized comfortably for close detail.';
    } else if (spec.category === 'architecture') {
      this.scaleHintText.text =
        'True Wing Ratio: All landmarks share exact 1 : 1,000 scale (1 mm = 1 m).';
    } else {
      this.scaleHintText.text =
        'True Wing Ratio: All planets share exact 1 : 200M scale (1 mm = 200 km).';
    }
  }

  private setCosmicBackdrop(enabled: boolean): void {
    this.cosmicBackdrop = enabled;
    this.starfieldDome.visible = enabled;
    const transition = xb.core.transition;
    if (!transition) return;

    const spec = getExhibitById(this.activeExhibitId);
    if (enabled) {
      transition.toVR({color: spec.backdropColor, targetAlpha: 0.94});
      this.statusText.text = 'Dark gallery & 2,400-star sky dome active.';
    } else {
      transition.toAR();
      this.statusText.text = 'AR passthrough mode active.';
    }
  }

  private async placeOnRoomSurface(): Promise<void> {
    if (this.placingSurface) return;
    this.placingSurface = true;
    this.placeButton.disabled = true;
    this.statusText.text = 'Scanning for a horizontal surface…';

    try {
      const placed = await xb.world.placeOnHorizontalSurface(
        this.modelViewer,
        {seconds: 2.5}
      );
      if (placed) {
        this.audio.playPinChime();
        this.statusText.text = 'Placed on detected horizontal surface.';
      } else {
        this.statusText.text =
          'No surface detected yet — drag the tray manually or try AR mode.';
      }
    } catch {
      this.statusText.text = 'Surface placement unavailable here.';
    } finally {
      this.placingSurface = false;
      this.placeButton.disabled = false;
    }
  }

  private resetExhibitPose(): void {
    this.audio.playSelectChime(1.0);
    this.modelViewer.position.copy(HERO_DEFAULT_POSITION);
    this.modelViewer.rotation.set(0, 0, 0);
    this.modelViewer.scale.setScalar(1);

    this.catalogCard.position.copy(CATALOG_DEFAULT_POSITION);
    this.catalogCard.rotation.set(0, 0.28, 0);
    this.catalogCard.scale.setScalar(1);

    this.inspectorCard.position.copy(INSPECTOR_DEFAULT_POSITION);
    this.inspectorCard.rotation.set(0, -0.28, 0);
    this.inspectorCard.scale.setScalar(1);

    this.explodeAmount = 0;
    this.explodeSlider.value = 0;
    this.explodeValueText.text = '0%';

    this.lightAngleDeg = 45;
    this.lightSlider.value = 45;
    this.lightValueText.text = '45°';
    this.updateKeyLightPosition();

    this.lastReportedScale = -1;
    this.updateScaleReadout();
    this.statusText.text = 'Pose, lighting, and cutaway reset.';
  }

  private updateScaleReadout(): void {
    const viewerScale = this.modelViewer.scale.x;
    if (Math.abs(viewerScale - this.lastReportedScale) < 0.002) return;
    this.lastReportedScale = viewerScale;

    const spec = getExhibitById(this.activeExhibitId);
    const baseDenominator =
      spec.category === 'architecture'
        ? ARCHITECTURE_TRUE_RATIO_DENOMINATOR
        : PLANETARY_TRUE_RATIO_DENOMINATOR;

    let activeFactor: number;
    if (this.viewMode === 'lineup') {
      activeFactor = spec.category === 'architecture' ? 0.92 : 0.62;
    } else {
      activeFactor =
        this.scaleMode === 'gallery-fit'
          ? spec.galleryFitScale
          : spec.trueRatioScale;
    }

    const effectiveDenom = baseDenominator / (activeFactor * viewerScale);
    const barRealMeters = effectiveDenom * 0.1;

    this.plaqueScaleText.text = `Scale 1 : ${formatLargeInteger(effectiveDenom)}  •  10 cm bar = ${formatRealDistance(barRealMeters)}`;
  }

  update(): void {
    const deltaTime = xb.getDeltaTime();
    this.elapsedTime += deltaTime;

    this.starfieldDome.update(deltaTime);

    this.currentExhibit?.update({
      deltaTime,
      elapsedTime: this.elapsedTime,
      explodeAmount: this.explodeAmount,
      autoRotate: this.autoRotate,
      sunDirection: this.sunDirection,
    });

    this.updateScaleReadout();
  }

  dispose(): void {
    this.audio.dispose();
    this.starfieldDome.dispose();
    this.currentExhibit?.dispose();
    this.currentExhibit = undefined;

    for (const r of this.scaleRulerResources) {
      r.dispose();
    }
    this.scaleRulerResources.length = 0;

    if (this.envRenderTarget) {
      if (xb.scene.environment === this.envRenderTarget.texture) {
        xb.scene.environment = null;
      }
      this.envRenderTarget.dispose();
      this.envRenderTarget = undefined;
    }
  }
}
