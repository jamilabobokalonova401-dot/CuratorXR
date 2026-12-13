import type {ExhibitId, ExhibitSpec} from '../types';

/**
 * Clean decimal shared scale constants for True Wing Ratio mode:
 * - Architectural Wing: 1 : 1,000 (1 millimeter in XR = 1 real meter)
 *   - Burj Khalifa (828 m) -> 0.828 m tall
 *   - Eiffel Tower (330 m) -> 0.330 m tall
 *   - Great Pyramid (146.6 m) -> 0.147 m tall (0.230 m base)
 *   - The Parthenon (13.7 m tall, 69.5 m long) -> 0.014 m tall, 0.070 m long
 * - Planetary Wing: 1 : 200,000,000 (1 millimeter in XR = 200 km)
 *   - Jupiter (139,820 km) -> 0.699 m globe
 *   - Saturn (120,536 km) -> 0.603 m globe (1.41 m rings)
 *   - Earth (12,742 km) -> 0.064 m globe
 *   - Mars (6,779 km) -> 0.034 m globe
 */
export const ARCHITECTURE_TRUE_RATIO_DENOMINATOR = 1_000;
export const PLANETARY_TRUE_RATIO_DENOMINATOR = 200_000_000;

export const EXHIBITS: readonly ExhibitSpec[] = [
  {
    id: 'burj-khalifa',
    category: 'architecture',
    name: 'Burj Khalifa',
    subtitle: 'Downtown Dubai, UAE',
    icon: 'apartment',
    eraOrType: '2010 • Neo-Futurist Megatall',
    locationOrOrbit: 'Dubai, UAE (25.1972° N)',
    realPrimaryMeters: 828,
    realPrimaryLabel: 'Height: 828 m (163 Floors)',
    realSecondaryLabel: 'Y-Plan Footprint • 24,348 Glass Panels',
    compositionLabel: 'Reinforced Concrete Core & Titanium Curtain Wall',
    description:
      'World’s tallest structure, stabilized by a Y-shaped buttressed concrete core that steps back in a spiral to confuse wind vortices.',
    galleryFitScale: 0.92,
    trueRatioScale: 1.0,
    backdropColor: 0x07101f,
    hotspots: [
      {
        id: 'burj-spire',
        title: 'Telescoping Spire',
        metric: '700 m – 828 m',
        detail:
          'A 4,000-ton structural steel spire jacked up from inside the building core, housing communication beacons.',
        localPosition: [0, 0.77, 0.02],
      },
      {
        id: 'burj-skydeck',
        title: 'At the Top SKY (Level 148)',
        metric: '555 m Altitude',
        detail:
          'World-class observation terrace where spiral setbacks reduce wind vortex shedding by over 40%.',
        localPosition: [0.04, 0.555, 0.03],
      },
      {
        id: 'burj-y-base',
        title: 'Buttressed Y-Core',
        metric: '3.7 m Concrete Raft',
        detail:
          'Three wings buttress a hexagonal central core inspired by the desert spider lily (Hymenocallis).',
        localPosition: [-0.07, 0.14, 0.06],
      },
    ],
  },
  {
    id: 'eiffel-tower',
    category: 'architecture',
    name: 'Eiffel Tower',
    subtitle: 'Champ de Mars, Paris',
    icon: 'cell_tower',
    eraOrType: '1889 • Wrought-Iron Lattice',
    locationOrOrbit: 'Paris, France (48.8584° N)',
    realPrimaryMeters: 330,
    realPrimaryLabel: 'Height: 330 m (incl. mast)',
    realSecondaryLabel: 'Base Span: 125 × 125 m',
    compositionLabel: '7,300 t Puddled Wrought Iron',
    description:
      'Constructed for the 1889 Exposition Universelle. Four parabolic lattice legs converge into three decks to channel wind load directly to masonry piers.',
    galleryFitScale: 1.85,
    trueRatioScale: 1.0,
    backdropColor: 0x0b1220,
    hotspots: [
      {
        id: 'eiffel-summit',
        title: 'Summit & Broadcast Mast',
        metric: '276 m – 330 m',
        detail:
          'Gustave Eiffel’s private summit apartment and modern DAB/TV antenna mast reaching 330 meters.',
        localPosition: [0, 0.295, 0.018],
      },
      {
        id: 'eiffel-deck2',
        title: 'Second Observation Deck',
        metric: '115.7 m Elevation',
        detail:
          'Where the four independent inclined elevator shafts transition to vertical summit cable lifts.',
        localPosition: [0.025, 0.116, 0.025],
      },
      {
        id: 'eiffel-arches',
        title: 'Ornamental Wind Arches',
        metric: '57.6 m First Deck',
        detail:
          'Decorative wrought-iron arches link the four masonry-anchored parabolic legs beneath the first promenade.',
        localPosition: [0, 0.042, 0.046],
      },
    ],
  },
  {
    id: 'great-pyramid',
    category: 'architecture',
    name: 'Great Pyramid of Giza',
    subtitle: 'Giza Necropolis, Egypt',
    icon: 'change_history',
    eraOrType: 'c. 2560 BCE • Fourth Dynasty',
    locationOrOrbit: 'Giza Plateau (29.9792° N)',
    realPrimaryMeters: 146.6,
    realPrimaryLabel: 'Height: 138.8 m (orig. 146.6 m)',
    realSecondaryLabel: 'Base: 230.3 m • Slope: 51.84°',
    compositionLabel: '2.3M Limestone & Granite Blocks',
    description:
      'Built for Pharaoh Khufu. Use Exploded View to part the limestone casing and inspect the Grand Gallery, King’s Chamber, and Queen’s Chamber.',
    galleryFitScale: 2.85,
    trueRatioScale: 1.0,
    backdropColor: 0x1a130b,
    hotspots: [
      {
        id: 'pyramid-apex',
        title: 'Electrum Pyramidion',
        metric: '146.6 m Original Apex',
        detail:
          'Historically capped with gilded electrum stone reflecting the Egyptian desert sun across the Nile Valley.',
        localPosition: [0, 0.145, 0.015],
      },
      {
        id: 'pyramid-kings',
        title: 'King’s Chamber & Gallery',
        metric: '43 m Interior Height',
        detail:
          'Red Aswan granite chamber topped by five stress-relieving compartments; slide Exploded View to inspect.',
        localPosition: [0.018, 0.055, 0.02],
      },
      {
        id: 'pyramid-queens',
        title: 'Queen’s Pyramids (G1-a/b)',
        metric: '46 m Base Width',
        detail:
          'Subsidiary limestone pyramids flanking Khufu’s eastern mortuary temple and causeway.',
        localPosition: [-0.04, 0.028, 0.14],
      },
    ],
  },
  {
    id: 'parthenon',
    category: 'architecture',
    name: 'The Parthenon',
    subtitle: 'Acropolis of Athens',
    icon: 'account_balance',
    eraOrType: '438 BCE • Classical Doric',
    locationOrOrbit: 'Athens, Greece (37.9715° N)',
    realPrimaryMeters: 69.5,
    realPrimaryLabel: 'Length: 69.5 m × Width: 30.9 m',
    realSecondaryLabel: 'Height: 13.7 m • 46 Doric Columns',
    compositionLabel: 'Pentelic Marble & Gold-Ivory Athena',
    description:
      'Dedicated to Athena Parthenos with subtle optical refinements (entasis). Slide Exploded View to lift the roof and reveal the inner sanctuary.',
    galleryFitScale: 7.4,
    trueRatioScale: 1.0,
    backdropColor: 0x111521,
    hotspots: [
      {
        id: 'parthenon-pediment',
        title: 'Sculpted Pediment & Roof',
        metric: '13.7 m Ridge Height',
        detail:
          'Carved marble gables depicting Athena’s birth and contest with Poseidon over Attica.',
        localPosition: [0, 0.015, 0.036],
      },
      {
        id: 'parthenon-cella',
        title: 'Athena Parthenos Sanctuary',
        metric: '12 m Inner Statue',
        detail:
          'Phidias’s gold-and-ivory cult statue inside the cella; lift the roof with Exploded View to see inside.',
        localPosition: [0, 0.009, 0],
      },
      {
        id: 'parthenon-peristyle',
        title: '8 × 17 Doric Peristyle',
        metric: '10.4 m Fluted Columns',
        detail:
          '46 Pentelic marble columns leaning microscopically inward so the temple appears perfectly rectilinear.',
        localPosition: [0.017, 0.008, 0.022],
      },
    ],
  },
  {
    id: 'jupiter-moons',
    category: 'planetary',
    name: 'Jupiter & Galilean Moons',
    subtitle: 'King of the Solar System',
    icon: 'blur_circular',
    eraOrType: 'Gas Giant • 5.20 AU',
    locationOrOrbit: 'Axial Tilt: 3.13° • 4 Galilean Moons',
    realPrimaryMeters: 139_820_000,
    realPrimaryLabel: 'Equatorial Dia: 142,984 km',
    realSecondaryLabel: 'Great Red Spot: 16,350 km Wide',
    compositionLabel: 'H₂/He Bands, Metallic Hydrogen & Rocky Core',
    description:
      'Largest planet in the Solar System, rotating in under 10 hours. Watch Io, Europa, Ganymede, and Callisto dance in orbital resonance.',
    galleryFitScale: 0.72,
    trueRatioScale: 1.0,
    backdropColor: 0x0b0806,
    hotspots: [
      {
        id: 'jupiter-grs',
        title: 'Great Red Spot',
        metric: '16,350 km Anticyclone',
        detail:
          'A persistent high-pressure storm wider than Earth, spinning counterclockwise for over 350 years.',
        localPosition: [0.18, 0.34, 0.31],
      },
      {
        id: 'jupiter-core',
        title: 'Metallic Hydrogen Mantle',
        metric: '40M Bar Core Pressure',
        detail:
          'Extreme pressure compresses hydrogen into an electrically conducting liquid metal generating Jupiter’s magnetosphere.',
        localPosition: [0, 0.43, 0.05],
      },
      {
        id: 'jupiter-moons',
        title: 'Galilean Moon Resonance',
        metric: 'Io • Europa • Ganymede • Callisto',
        detail:
          'Io, Europa, and Ganymede orbit in an exact 4:2:1 Laplace resonance, heating Io’s volcanoes and Europa’s subsurface ocean.',
        localPosition: [0.56, 0.43, 0],
      },
    ],
  },
  {
    id: 'saturn-rings',
    category: 'planetary',
    name: 'Saturn & Rings',
    subtitle: 'Ringed Gas Giant',
    icon: 'brightness_2',
    eraOrType: 'Gas Giant • 9.58 AU',
    locationOrOrbit: 'Axial Tilt: 26.73° • Oblate 0.90',
    realPrimaryMeters: 120_536_000,
    realPrimaryLabel: 'Equatorial Dia: 120,536 km',
    realSecondaryLabel: 'Main Rings: 282,000 km Span',
    compositionLabel: 'H₂/He Envelope & 99% Water-Ice Rings',
    description:
      'Rapid 10.7-hour spin visibly flattens Saturn’s poles. Notice the dark Cassini Division carved by Mimas between the bright B-ring and outer A-ring.',
    galleryFitScale: 0.5,
    trueRatioScale: 1.0,
    backdropColor: 0x070812,
    hotspots: [
      {
        id: 'saturn-cassini',
        title: 'Cassini Division',
        metric: '4,800 km Wide Gap',
        detail:
          'A dramatic 4,800 km cleared lane between the dense B-ring and outer A-ring maintained by orbital resonance with Mimas.',
        localPosition: [0.55, 0.4, 0.14],
      },
      {
        id: 'saturn-oblate',
        title: 'Oblate Polar Flattening',
        metric: '10% Equatorial Bulge',
        detail:
          'Saturn’s low density (less than water!) and 10.7-hour spin flatten its polar diameter by 11,800 km.',
        localPosition: [0, 0.67, 0.05],
      },
      {
        id: 'saturn-titan',
        title: 'Titan Moon',
        metric: '5,149 km • Nitrogen Haze',
        detail:
          'Larger than Mercury and the only moon with a dense atmosphere and liquid methane seas.',
        localPosition: [0.76, 0.4, 0],
      },
    ],
  },
  {
    id: 'earth-moon',
    category: 'planetary',
    name: 'Earth & Moon',
    subtitle: 'Terran Planetary System',
    icon: 'public',
    eraOrType: 'Terrestrial Planet • 1.00 AU',
    locationOrOrbit: 'Axial Tilt: 23.44° • 1 Moon',
    realPrimaryMeters: 12_742_000,
    realPrimaryLabel: 'Diameter: 12,742 km',
    realSecondaryLabel: 'Moon: 3,474 km (0.27× Earth)',
    compositionLabel: 'Oceans, Silicate Mantle & Iron Core',
    description:
      'Ocean world with Rayleigh atmosphere, live Day/Night Terminator city lights (sweep Light Angle!), and scale-accurate Moon.',
    galleryFitScale: 6.2,
    trueRatioScale: 1.0,
    backdropColor: 0x040814,
    hotspots: [
      {
        id: 'earth-terminator',
        title: 'Day/Night City Lights',
        metric: 'Atmosphere & Night Glow',
        detail:
          'Sweep the Light Angle slider to watch golden urban light grids illuminate Earth’s night hemisphere.',
        localPosition: [0.024, 0.05, 0.024],
      },
      {
        id: 'earth-core',
        title: 'Geodynamo Iron Core',
        metric: '5,400 °C Inner Core',
        detail:
          'Convecting liquid iron outer core drives Earth’s protective geomagnetic field; open via Exploded View.',
        localPosition: [0, 0.047, 0.01],
      },
      {
        id: 'earth-moon-pin',
        title: 'Luna (0.27× Earth)',
        metric: '3,474 km Diameter',
        detail:
          'Unusually large relative to its host planet, stabilizing Earth’s 23.44° axial tilt and climate cycles.',
        localPosition: [0.092, 0.047, 0],
      },
    ],
  },
  {
    id: 'mars-system',
    category: 'planetary',
    name: 'Mars & Moons',
    subtitle: 'The Red Planet',
    icon: 'circle',
    eraOrType: 'Terrestrial Planet • 1.52 AU',
    locationOrOrbit: 'Axial Tilt: 25.19° • Phobos & Deimos',
    realPrimaryMeters: 6_779_000,
    realPrimaryLabel: 'Diameter: 6,779 km (0.53× Earth)',
    realSecondaryLabel: 'Olympus Mons: 21.9 km Tall',
    compositionLabel: 'Iron-Oxide Basalt & CO₂ Polar Caps',
    description:
      'Home to Valles Marineris and Olympus Mons—nearly 3× Everest’s height. Open Exploded View to examine its thick lithosphere and iron-sulfide core.',
    galleryFitScale: 10.6,
    trueRatioScale: 1.0,
    backdropColor: 0x110908,
    hotspots: [
      {
        id: 'mars-valles',
        title: 'Valles Marineris',
        metric: '4,000 km Rift Canyon',
        detail:
          'A tectonic canyon system spanning nearly one-fifth of Mars’s circumference and reaching 7 km deep.',
        localPosition: [0.012, 0.026, 0.013],
      },
      {
        id: 'mars-caps',
        title: 'Polar CO₂ Ice Caps',
        metric: 'Seasonal Dry Ice',
        detail:
          'Layered water ice and seasonal carbon dioxide frost that sublimates each Martian spring.',
        localPosition: [0, 0.044, 0.004],
      },
      {
        id: 'mars-phobos',
        title: 'Phobos & Deimos',
        metric: '22 km & 12 km Moons',
        detail:
          'Captured asteroid-like moons; Phobos orbits faster than Mars rotates, rising in the west and setting in the east.',
        localPosition: [0.03, 0.026, 0],
      },
    ],
  },
];

export function getExhibitById(id: ExhibitId): ExhibitSpec {
  return EXHIBITS.find((e) => e.id === id) ?? EXHIBITS[0];
}
