export type MapEdition = 'gta6' | 'gta5'

export interface MapLocation {
  id: string
  name: string
  category: string
  distanceText: string
  description: string
  uvX: number
  uvY: number
}

export interface MapConfig {
  id: MapEdition
  title: string
  subtitle: string
  scaleLabel: string
  locations: MapLocation[]
  walkTitle: string
  walkLines: string[]
  goodToKnowLines: string[]
  sunSchedule: Array<{ day: string; rise: string; set: string }>
}

export interface LiveZoneInfo {
  name: string
  distanceText: string
  description: string
}

/**
 * Retourne dynamiquement les infos précises de N'IMPORTE QUEL point (u, v) de la carte en temps réel
 * (quartier proche, région naturelle, autoroute, baie ou océan) + calcul de distance exact en km !
 */
export function resolveDynamicZoneInfo(
  edition: MapEdition,
  u: number,
  v: number,
): LiveZoneInfo {
  const cfg = GTA_MAPS[edition]
  // Point de référence pour le calcul de distance en direct (Ocean Beach pour GTA 6, Downtown LS pour GTA 5)
  const origin = cfg.locations[0]
  const scaleKmX = edition === 'gta6' ? 78 : 34
  const scaleKmY = edition === 'gta6' ? 52 : 24
  const distKm = Math.hypot(
    (u - origin.uvX) * scaleKmX,
    (v - origin.uvY) * scaleKmY,
  )
  const refName = edition === 'gta6' ? 'Ocean Beach' : 'Downtown LS'

  // 1. Cherche le quartier / point d'intérêt le plus proche
  let nearest = cfg.locations[0]
  let minD = Infinity
  for (const loc of cfg.locations) {
    const d = Math.hypot(u - loc.uvX, v - loc.uvY)
    if (d < minD) {
      minD = d
      nearest = loc
    }
  }

  // Si on survole dans le périmètre d'un quartier connu -> affiche ses infos avec la distance exacte calculée en temps réel !
  if (minD < 0.075) {
    const distLabel =
      distKm < 0.4
        ? `${nearest.category} · Center`
        : `${nearest.category} · ${distKm.toFixed(1)} km from ${refName}`
    return {
      name: nearest.name,
      distanceText: distLabel,
      description: nearest.description,
    }
  }

  // 2. Sinon, détermine dynamiquement la région géographique / maritime exacte sous le pin !
  if (edition === 'gta6') {
    if (u > 0.80) {
      return {
        name: 'Atlantic Ocean',
        distanceText: `Open Waters · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Deep offshore shipping lanes, coral drop-offs, and fast coast guard interceptors.',
      }
    }
    if (u > 0.70 && u <= 0.76 && v > 0.34 && v < 0.64) {
      return {
        name: 'Biscayne Lagoon',
        distanceText: `Bay Waters · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Calm turquoise intracoastal waters crisscrossed by yachts, jet-skis, and causeway bridges.',
      }
    }
    if (v > 0.76 && u < 0.66 && u > 0.18) {
      return {
        name: 'Florida Straits & Keys Reef',
        distanceText: `Mariana County · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Shallow turquoise sandbars, Overseas Highway concrete viaducts, and sunken wrecks.',
      }
    }
    if (u < 0.21 || (u < 0.34 && v > 0.56)) {
      return {
        name: 'Gulf of Leonida',
        distanceText: `Western Waters · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Warm western gulf waters bordering Kelly County sand spits and smuggling coves.',
      }
    }
    if (v < 0.25 && u >= 0.18 && u <= 0.66) {
      return {
        name: 'Lummox Backcountry',
        distanceText: `Northern Frontier · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Dense pine woods, red-clay logging tracks, and winding mountain highways.',
      }
    }
    if (v >= 0.52 && v <= 0.74 && u >= 0.36 && u <= 0.66) {
      return {
        name: 'Grassrivers Basin',
        distanceText: `Wetlands · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Sawgrass prairies, cypress domes, airboat shortcuts, and misty mangrove channels.',
      }
    }
    return {
      name: 'Central Leonida Plains',
      distanceText: `Inland · ${distKm.toFixed(1)} km from ${refName}`,
      description:
        'Sun-drenched rural highways, citrus groves, ranchlands, and dusty county crossroads.',
    }
  } else {
    // Zones régionales dynamiques GTA V
    if (u < 0.29 || u > 0.67 || v < 0.08 || v > 0.90) {
      return {
        name: 'Pacific Ocean',
        distanceText: `Coastal Waters · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Deep ocean swells surrounding Southern San Andreas, kelp forests, and submarine trenches.',
      }
    }
    if (v < 0.30) {
      return {
        name: 'Chiliad Mountain State Wilderness',
        distanceText: `Blaine North · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Rugged alpine ridges, redwood valleys, Raton Canyon cliffs, and off-road trails.',
      }
    }
    if (v < 0.52) {
      return {
        name: 'Grand Senora & Blaine County',
        distanceText: `Badlands · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Arid Joshua-tree desert, Route 68 motels, oil derricks, and Alamo Sea salt flats.',
      }
    }
    if (v < 0.66) {
      return {
        name: 'Vinewood & Tataviam Hills',
        distanceText: `Hill Country · ${distKm.toFixed(1)} km from ${refName}`,
        description:
          'Chaparral canyons, scenic overlooks, reservoirs, and winding hillside boulevards.',
      }
    }
    return {
      name: 'Greater Los Santos Metro',
      distanceText: `Los Santos · ${distKm.toFixed(1)} km from ${refName}`,
      description:
        'Sprawling urban neighborhoods, palm-lined boulevards, and interconnected freeways.',
    }
  }
}

export const GTA_MAPS: Record<MapEdition, MapConfig> = {
  gta6: {
    id: 'gta6',
    title: 'Leonida · Vice City',
    subtitle: 'Touring map · 1 : 150 000',
    scaleLabel: '0       5 km',
    walkTitle: 'The run',
    walkLines: [
      'Ocean Beach to Key Lento,',
      'about 42 km across the causeways.',
      'Grassrivers is airboat territory.',
      'Watch for gators past sundown.',
    ],
    goodToKnowLines: [
      'Tropical storms roll in fast.',
      'Toll bridges link Starfish Island.',
      'VCPD patrols Ocean Drive nightly.',
      '24/7 gas stations along I-95.',
    ],
    sunSchedule: [
      { day: 'Mon', rise: '6:28', set: '19:44' },
      { day: 'Tue', rise: '6:29', set: '19:43' },
      { day: 'Wed', rise: '6:30', set: '19:42' },
      { day: 'Thu', rise: '6:31', set: '19:41' },
    ],
    locations: [
      {
        id: 'ocean-beach',
        name: 'Ocean Beach',
        category: 'District · Vice-Dale',
        distanceText: 'Art Deco Strip · 0.0 km from Ocean Drive',
        description:
          'Neon-lit hotels, pastel Art Deco facades, and white sand beaches packed day and night.',
        uvX: 0.772,
        uvY: 0.565,
      },
      {
        id: 'vice-city-downtown',
        name: 'Vice City Downtown',
        category: 'Urban Core · Vice-Dale',
        distanceText: 'Financial Hub · 4.8 km NW of Ocean Beach',
        description:
          'Glass skyscrapers, expressway interchanges, luxury penthouses, and VCPD air patrols.',
        uvX: 0.685,
        uvY: 0.435,
      },
      {
        id: 'la-perle',
        name: 'La Perle & Little Haiti',
        category: 'Neighborhood · North Vice',
        distanceText: 'Cultural District · 6.1 km N of Downtown',
        description:
          'Dense residential avenues, Caribbean markets, murals, and bustling local boulevards.',
        uvX: 0.675,
        uvY: 0.345,
      },
      {
        id: 'starfish-island',
        name: 'Starfish Island',
        category: 'Private Island · Biscayne Bay',
        distanceText: 'Gated Estates · 2.4 km W of Ocean Beach',
        description:
          'Waterfront billionaire mansions linked by Venetian causeway toll bridges.',
        uvX: 0.73,
        uvY: 0.495,
      },
      {
        id: 'vcia',
        name: 'Vice City Intl. Airport',
        category: 'Aviation · West Vice-Dale',
        distanceText: 'Runway 09R · 7.2 km W of Downtown',
        description:
          'Parallel commercial runways, cargo terminals, and radar towers bordering the wetlands.',
        uvX: 0.618,
        uvY: 0.495,
      },
      {
        id: 'port-vice-city',
        name: 'Port Vice City',
        category: 'Harbor · South Bay',
        distanceText: 'Container Docks · 3.6 km SW of Ocean Beach',
        description:
          'Deep-water cruise piers, gantry cranes, freight yards, and midnight speedboat channels.',
        uvX: 0.688,
        uvY: 0.595,
      },
      {
        id: 'grassrivers',
        name: 'Grassrivers',
        category: 'Wetlands · Everglades',
        distanceText: 'Mangrove Basin · 18.5 km W of Vice City',
        description:
          'Braided river channels, airboat trails, stilt shacks, and gators in dark waters.',
        uvX: 0.465,
        uvY: 0.625,
      },
      {
        id: 'lake-leonida',
        name: 'Lake Leonida & Ambrosia',
        category: 'Inland · Central Leonida',
        distanceText: 'Inland Sea · 24.0 km NW of Vice City',
        description:
          'Huge freshwater lake bordered by Ambrosia sugar refineries and grid-iron farm roads.',
        uvX: 0.52,
        uvY: 0.39,
      },
      {
        id: 'port-gellhorn',
        name: 'Port Gellhorn',
        category: 'Gulf Coast · Kelly County',
        distanceText: 'Industrial Bay · 34.2 km W of Vice City',
        description:
          'Working-class harbor, faded strip malls, raceway oval, and coastal motel strips.',
        uvX: 0.255,
        uvY: 0.46,
      },
      {
        id: 'mount-kalaga',
        name: 'Mount Kalaga Park',
        category: 'Highlands · Lummox County',
        distanceText: 'Northern Ridge · 46.0 km N of Vice City',
        description:
          'Steep elevation contours, canyon rapids, pine forests, and remote lookout towers.',
        uvX: 0.44,
        uvY: 0.165,
      },
      {
        id: 'leonida-keys',
        name: 'Leonida Keys (Key Lento)',
        category: 'Archipelago · Mariana County',
        distanceText: 'Overseas Hwy · 39.4 km S of Vice City',
        description:
          'Coral islands strung along seven-mile concrete bridges, marinas, and seaplane coves.',
        uvX: 0.385,
        uvY: 0.855,
      },
    ],
  },
  gta5: {
    id: 'gta5',
    title: 'Los Santos · San Andreas',
    subtitle: 'Highway map · 1 : 120 000',
    scaleLabel: '0       4 km',
    walkTitle: 'The tour',
    walkLines: [
      'Del Perro Pier up to Mount Chiliad,',
      'about 14 km via Great Ocean Hwy.',
      'Vinewood Hills winds steep & tight.',
      'Sandy Shores sits past the pass.',
    ],
    goodToKnowLines: [
      'Smog clears over Vinewood at dusk.',
      'LSIA expressway jams at rush hour.',
      'Fort Zancudo airspace is restricted.',
      '24/7 stops dot Route 68 & Senora.',
    ],
    sunSchedule: [
      { day: 'Mon', rise: '6:12', set: '19:52' },
      { day: 'Tue', rise: '6:13', set: '19:51' },
      { day: 'Wed', rise: '6:14', set: '19:50' },
      { day: 'Thu', rise: '6:15', set: '19:49' },
    ],
    locations: [
      {
        id: 'downtown-ls',
        name: 'Downtown Los Santos',
        category: 'Urban Core · Pillbox Hill',
        distanceText: 'Maze Bank Tower · 0.0 km center',
        description:
          'Dense downtown street grid, skyscrapers, metro stations, and Olympic Fwy cloverleafs.',
        uvX: 0.515,
        uvY: 0.725,
      },
      {
        id: 'vinewood-hills',
        name: 'Vinewood & Observatory',
        category: 'Hills · North Los Santos',
        distanceText: 'Galileo Ridge · 4.1 km N of Downtown',
        description:
          'Switchback canyon roads, celebrity estates, Vinewood Boulevard, and city overlooks.',
        uvX: 0.535,
        uvY: 0.585,
      },
      {
        id: 'vespucci-beach',
        name: 'Vespucci & Del Perro',
        category: 'Coast · West Los Santos',
        distanceText: 'Pleasure Pier · 3.9 km W of Downtown',
        description:
          'Venetian canals, beachfront boardwalk, Del Perro Pier ferris wheel, and coastal lanes.',
        uvX: 0.385,
        uvY: 0.745,
      },
      {
        id: 'port-of-ls',
        name: 'Port of South Los Santos',
        category: 'Harbor · Terminal & Elysian',
        distanceText: 'Miriam Turner Overpass · 5.4 km S of Downtown',
        description:
          'Shipyards, suspension bridges, dry docks, and industrial freight rail yards.',
        uvX: 0.545,
        uvY: 0.875,
      },
      {
        id: 'lsia',
        name: 'Los Santos Intl. Airport',
        category: 'Aviation · Southwest Peninsula',
        distanceText: 'Runway 24L · 6.2 km SW of Downtown',
        description:
          'Twin parallel runways, semicircular terminal loop, and private jet hangars.',
        uvX: 0.415,
        uvY: 0.855,
      },
      {
        id: 'sandy-shores',
        name: 'Sandy Shores & Alamo Sea',
        category: 'Desert · Blaine County',
        distanceText: 'Airfield · 11.4 km N via Senora Fwy',
        description:
          'Gravel street grid along the Alamo Sea, dusty airstrip, and Grand Senora oilfields.',
        uvX: 0.565,
        uvY: 0.395,
      },
      {
        id: 'fort-zancudo',
        name: 'Fort Zancudo',
        category: 'Military · Lago Zancudo',
        distanceText: 'Restricted Runway · 12.8 km NW of LS',
        description:
          'Military airbase runway flanked by tidal marshes, Mount Josiah cliffs, and Route 1.',
        uvX: 0.335,
        uvY: 0.445,
      },
      {
        id: 'mount-chiliad',
        name: 'Mount Chiliad',
        category: 'Summit · Chiliad Wilderness',
        distanceText: '798 m Peak · 17.6 km N of Downtown',
        description:
          'Steep concentric elevation lines, ridges, hiking switchbacks, and aerial tramway.',
        uvX: 0.485,
        uvY: 0.185,
      },
      {
        id: 'paleto-bay',
        name: 'Paleto Bay',
        category: 'Town · Northern Tip',
        distanceText: 'Procopio Promenade · 20.1 km N of LS',
        description:
          'Compact coastal street grid nestled at the foot of Mount Chiliad along the ocean.',
        uvX: 0.425,
        uvY: 0.115,
      },
    ],
  },
}

const TEX_W = 2800
const TEX_H = 1866

function applyFabricTextureAndCreases(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) {
  ctx.save()

  // Trame textile micro-tissée
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.018)'
  ctx.lineWidth = 1
  for (let y = 0; y < h; y += 4) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.014)'
  for (let x = 0; x < w; x += 4) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }

  // Pliures physiques subtiles 3x2
  const foldXs = [w / 3, (w * 2) / 3]
  for (const fx of foldXs) {
    const g = ctx.createLinearGradient(fx - 20, 0, fx + 20, 0)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(0.46, 'rgba(0,0,0,0.36)')
    g.addColorStop(0.52, 'rgba(255,255,255,0.065)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(fx - 20, 0, 40, h)
  }

  const fy = h / 2
  const gy = ctx.createLinearGradient(0, fy - 20, 0, fy + 20)
  gy.addColorStop(0, 'rgba(0,0,0,0)')
  gy.addColorStop(0.46, 'rgba(0,0,0,0.36)')
  gy.addColorStop(0.52, 'rgba(255,255,255,0.065)')
  gy.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gy
  ctx.fillRect(0, fy - 20, w, 40)

  ctx.restore()
}

/**
 * Dessine un vrai maillage de rues urbaines (blocs de quartiers, avenues, ruelles)
 */
function drawUrbanStreetGrid(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
  spacingPx: number,
  opacity = 0.28,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angleRad)

  // Découpe elliptique irrégulière pour que le quartier s'intègre organiquement
  ctx.beginPath()
  for (let a = 0; a < Math.PI * 2; a += 0.2) {
    const wobble = 1 + 0.12 * Math.sin(a * 5) + 0.08 * Math.cos(a * 3)
    const px = Math.cos(a) * rx * wobble
    const py = Math.sin(a) * ry * wobble
    if (a === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.clip()

  ctx.strokeStyle = `rgba(230, 235, 242, ${opacity})`
  ctx.lineWidth = 1.1

  for (let x = -rx * 1.2; x <= rx * 1.2; x += spacingPx) {
    ctx.beginPath()
    ctx.moveTo(x, -ry * 1.2)
    ctx.lineTo(x, ry * 1.2)
    ctx.stroke()
  }
  for (let y = -ry * 1.2; y <= ry * 1.2; y += spacingPx * 0.85) {
    ctx.beginPath()
    ctx.moveTo(-rx * 1.2, y)
    ctx.lineTo(rx * 1.2, y)
    ctx.stroke()
  }

  // Artères majeures tous les 4 pâtés de maisons
  ctx.strokeStyle = `rgba(245, 248, 252, ${Math.min(0.65, opacity * 1.8)})`
  ctx.lineWidth = 1.9
  for (let x = -rx * 1.2; x <= rx * 1.2; x += spacingPx * 4) {
    ctx.beginPath()
    ctx.moveTo(x, -ry * 1.2)
    ctx.lineTo(x, ry * 1.2)
    ctx.stroke()
  }
  for (let y = -ry * 1.2; y <= ry * 1.2; y += spacingPx * 3.4) {
    ctx.beginPath()
    ctx.moveTo(-rx * 1.2, y)
    ctx.lineTo(rx * 1.2, y)
    ctx.stroke()
  }

  ctx.restore()
}

/**
 * Dessine des pistes d'aéroport réalistes (pistes croisées + taxiways)
 */
function drawAirportRunways(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  ctx.strokeStyle = 'rgba(245, 247, 250, 0.82)'
  ctx.lineWidth = 4.5
  // Piste parallèle nord
  ctx.beginPath()
  ctx.moveTo(-42, -12)
  ctx.lineTo(44, -12)
  ctx.stroke()

  // Piste parallèle sud
  ctx.beginPath()
  ctx.moveTo(-38, 12)
  ctx.lineTo(48, 12)
  ctx.stroke()

  // Piste diagonale transversale
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(-26, 22)
  ctx.lineTo(30, -24)
  ctx.stroke()

  // Taxiways fins
  ctx.lineWidth = 1.4
  ctx.strokeStyle = 'rgba(220, 225, 232, 0.5)'
  ctx.strokeRect(-28, -12, 56, 24)
  ctx.restore()
}

/**
 * Dessine des courbes topographiques d'altitude organiques (collines & montagnes)
 */
function drawTopographicContours(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rings: number,
  seed: number,
) {
  ctx.save()
  ctx.strokeStyle = 'rgba(225, 230, 238, 0.24)'
  ctx.lineWidth = 1.35

  for (let r = 1; r <= rings; r++) {
    const frac = r / rings
    ctx.beginPath()
    for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.12) {
      const noise =
        1 +
        0.14 * Math.sin(a * 3 + seed + r * 0.6) +
        0.09 * Math.cos(a * 5 - seed * 1.3) +
        0.05 * Math.sin(a * 8 + r)
      const px = cx + Math.cos(a) * rx * frac * noise
      const py = cy + Math.sin(a) * ry * frac * noise
      if (a === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Remplit un polygone terrestre avec la trame de points Halftone + Clipping retourné pour dessiner rivières/rues dedans
 */
function drawDetailedLandmass(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  w: number,
  h: number,
  densityFn: (nx: number, ny: number) => number,
  interiorDetailsFn?: () => void,
) {
  ctx.save()
  ctx.beginPath()
  points.forEach(([nx, ny], idx) => {
    if (idx === 0) ctx.moveTo(nx * w, ny * h)
    else ctx.lineTo(nx * w, ny * h)
  })
  ctx.closePath()

  ctx.fillStyle = '#202226'
  ctx.fill()
  ctx.clip()

  // Matrice fine de points topographiques (comme sur la carte de San Francisco d'Adi)
  const step = 10
  for (let py = 0; py < h; py += step) {
    for (let px = 0; px < w; px += step) {
      const nx = px / w
      const ny = py / h
      const d = densityFn(nx, ny)
      if (d > 0.06) {
        const size = Math.min(3.8, 0.9 + d * 2.9)
        const alpha = Math.min(0.76, 0.1 + d * 0.58)
        ctx.fillStyle = `rgba(232, 236, 242, ${alpha.toFixed(2)})`
        ctx.fillRect(px - size / 2, py - size / 2, size, size)
      }
    }
  }

  // Détails intérieurs découpés proprement à l'intérieur des côtes (rues, rivières, parcs, reliefs)
  if (interiorDetailsFn) {
    interiorDetailsFn()
  }

  ctx.restore()

  // Trait de côte blanc ciselé
  ctx.save()
  ctx.beginPath()
  points.forEach(([nx, ny], idx) => {
    if (idx === 0) ctx.moveTo(nx * w, ny * h)
    else ctx.lineTo(nx * w, ny * h)
  })
  ctx.closePath()
  ctx.strokeStyle = 'rgba(230, 234, 240, 0.82)'
  ctx.lineWidth = 2.2
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

/**
 * Génère la carte RECTO ultra-détaillée (2800x1866)
 */
export function buildFrontMapCanvas(edition: MapEdition): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = TEX_W
  canvas.height = TEX_H
  const ctx = canvas.getContext('2d')!
  const cfg = GTA_MAPS[edition]

  // 1. Fond océan anthracite sombre + Grille de coordonnées nautiques ultra-subtile
  const bgGrad = ctx.createRadialGradient(
    TEX_W * 0.5,
    TEX_H * 0.5,
    120,
    TEX_W * 0.5,
    TEX_H * 0.5,
    TEX_W * 0.75,
  )
  bgGrad.addColorStop(0, '#1c1e21')
  bgGrad.addColorStop(1, '#131416')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, TEX_W, TEX_H)

  // Carroyage cartographique discret (Graticule)
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.028)'
  ctx.lineWidth = 1
  for (let gx = 0; gx <= TEX_W; gx += TEX_W / 12) {
    ctx.beginPath()
    ctx.moveTo(gx, 0)
    ctx.lineTo(gx, TEX_H)
    ctx.stroke()
  }
  for (let gy = 0; gy <= TEX_H; gy += TEX_H / 8) {
    ctx.beginPath()
    ctx.moveTo(0, gy)
    ctx.lineTo(TEX_W, gy)
    ctx.stroke()
  }
  ctx.restore()

  if (edition === 'gta6') {
    // --- CARTE HAUTE PRÉCISION DE GTA VI : LEONIDA & VICE CITY ---
    const leonidaCoast: Array<[number, number]> = [
      [0.17, 0.06],
      [0.25, 0.045],
      [0.36, 0.05],
      [0.46, 0.048],
      [0.55, 0.065],
      [0.62, 0.095],
      [0.655, 0.15],
      [0.675, 0.22],
      [0.705, 0.29],
      [0.72, 0.35],
      [0.71, 0.39], // North Bay
      [0.695, 0.42],
      [0.702, 0.46], // Downtown waterfront
      [0.685, 0.50],
      [0.698, 0.54],
      [0.708, 0.585], // Port Vice City piers
      [0.682, 0.605],
      [0.672, 0.64],
      [0.645, 0.685],
      [0.605, 0.725], // Southern tip mainland
      [0.555, 0.74],
      [0.505, 0.728],
      [0.465, 0.705], // Flamingo / Mangrove Bay
      [0.43, 0.685],
      [0.395, 0.655],
      [0.365, 0.61],
      [0.34, 0.57],
      [0.305, 0.545],
      [0.265, 0.525], // Port Gellhorn Harbor
      [0.285, 0.485], // Inner Gellhorn Bay
      [0.255, 0.455],
      [0.215, 0.48], // Gellhorn Peninsula
      [0.19, 0.44],
      [0.195, 0.39],
      [0.225, 0.355],
      [0.255, 0.33],
      [0.235, 0.275],
      [0.195, 0.22],
      [0.165, 0.14],
    ]

    drawDetailedLandmass(
      ctx,
      leonidaCoast,
      TEX_W,
      TEX_H,
      (nx, ny) => {
        const dVice = Math.exp(-((nx - 0.67) ** 2 + (ny - 0.44) ** 2) / 0.007) * 0.9
        const dLaPerle = Math.exp(-((nx - 0.68) ** 2 + (ny - 0.34) ** 2) / 0.005) * 0.8
        const dKalaga = Math.exp(-((nx - 0.44) ** 2 + (ny - 0.17) ** 2) / 0.014) * 0.72
        const dGellhorn = Math.exp(-((nx - 0.25) ** 2 + (ny - 0.46) ** 2) / 0.005) * 0.82
        const dAmbrosia = Math.exp(-((nx - 0.56) ** 2 + (ny - 0.44) ** 2) / 0.006) * 0.55
        const swampPattern =
          ny > 0.53 && nx > 0.38 && nx < 0.65
            ? 0.22 + 0.18 * Math.sin(nx * 95 + ny * 40) * Math.cos(ny * 85)
            : 0.08
        return Math.max(dVice, dLaPerle, dKalaga, dGellhorn, dAmbrosia, swampPattern)
      },
      () => {
        // 1. Grilles de rues détaillées (Street Grids)
        // Vice City Downtown + Little Havana + La Perle
        drawUrbanStreetGrid(ctx, 0.675 * TEX_W, 0.43 * TEX_H, 165, 220, 0.04, 11, 0.34)
        drawUrbanStreetGrid(ctx, 0.675 * TEX_W, 0.33 * TEX_H, 115, 110, -0.05, 12, 0.28)
        // Homestead / Southside
        drawUrbanStreetGrid(ctx, 0.635 * TEX_W, 0.58 * TEX_H, 110, 95, 0.02, 13, 0.24)
        // Port Gellhorn (Côte Ouest)
        drawUrbanStreetGrid(ctx, 0.25 * TEX_W, 0.45 * TEX_H, 130, 110, -0.18, 11, 0.32)
        // Parcelles agricoles d'Ambrosia (Sud-Est du Lac Leonida)
        drawUrbanStreetGrid(ctx, 0.575 * TEX_W, 0.45 * TEX_H, 105, 85, 0.0, 22, 0.22)
        // Bourgades du Nord (Leonard / Lummox)
        drawUrbanStreetGrid(ctx, 0.61 * TEX_W, 0.18 * TEX_H, 75, 60, 0.12, 13, 0.22)

        // 2. Courbes topographiques détaillées (Mount Kalaga & Redhill)
        drawTopographicContours(ctx, 0.44 * TEX_W, 0.165 * TEX_H, 230, 115, 7, 1.4)
        drawTopographicContours(ctx, 0.27 * TEX_W, 0.15 * TEX_H, 140, 85, 5, 3.1)
        drawTopographicContours(ctx, 0.56 * TEX_W, 0.13 * TEX_H, 120, 70, 4, 5.2)

        // 3. Réseau hydrographique : Rivières Kalaga & Canaux de drainage des Grassrivers
        ctx.save()
        ctx.strokeStyle = '#15171a'
        ctx.lineWidth = 5.5
        ctx.lineCap = 'round'
        // Rivière du Nord vers Lake Leonida
        ctx.beginPath()
        ctx.moveTo(0.43 * TEX_W, 0.08 * TEX_H)
        ctx.bezierCurveTo(
          0.46 * TEX_W,
          0.18 * TEX_H,
          0.48 * TEX_W,
          0.26 * TEX_H,
          0.51 * TEX_W,
          0.34 * TEX_H,
        )
        ctx.stroke()
        ctx.strokeStyle = 'rgba(220, 226, 234, 0.45)'
        ctx.lineWidth = 1.2
        ctx.stroke()

        // Bras marécageux tressés dans Grassrivers (Everglades)
        for (let s = 0; s < 5; s++) {
          const sx = (0.48 + s * 0.025) * TEX_W
          ctx.beginPath()
          ctx.moveTo(sx, 0.44 * TEX_H)
          ctx.bezierCurveTo(
            sx - 45 + s * 12,
            0.54 * TEX_H,
            sx - 85 + s * 18,
            0.62 * TEX_H,
            sx - 115 + s * 22,
            0.71 * TEX_H,
          )
          ctx.strokeStyle = 'rgba(220, 226, 234, 0.22)'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
        ctx.restore()

        // 4. Aéroport International de Vice City (VCIA)
        drawAirportRunways(ctx, 0.618 * TEX_W, 0.495 * TEX_H, 1.15)
      },
    )

    // LAKE LEONIDA (Grand lac central découpé avec île Krows Nest)
    ctx.save()
    const lakePts: Array<[number, number]> = [
      [0.48, 0.335],
      [0.52, 0.325],
      [0.558, 0.34],
      [0.578, 0.385],
      [0.562, 0.435],
      [0.525, 0.45],
      [0.485, 0.435],
      [0.465, 0.39],
    ]
    ctx.beginPath()
    lakePts.forEach(([nx, ny], i) => {
      if (i === 0) ctx.moveTo(nx * TEX_W, ny * TEX_H)
      else ctx.lineTo(nx * TEX_W, ny * TEX_H)
    })
    ctx.closePath()
    ctx.fillStyle = '#15171a'
    ctx.fill()
    ctx.strokeStyle = 'rgba(230, 234, 240, 0.72)'
    ctx.lineWidth = 1.9
    ctx.stroke()
    ctx.restore()

    // VICE BEACH / OCEAN BEACH (Longue île barrière Est avec vraie grille Art Déco)
    const viceBeachPoly: Array<[number, number]> = [
      [0.756, 0.31],
      [0.778, 0.32],
      [0.792, 0.42],
      [0.79, 0.52],
      [0.78, 0.595],
      [0.76, 0.605],
      [0.75, 0.54],
      [0.754, 0.43],
    ]
    drawDetailedLandmass(
      ctx,
      viceBeachPoly,
      TEX_W,
      TEX_H,
      () => 0.88,
      () => {
        drawUrbanStreetGrid(ctx, 0.772 * TEX_W, 0.47 * TEX_H, 55, 240, 0.03, 9, 0.42)
      },
    )

    // ÎLES DE BISCAYNE BAY : Starfish Island, Prawn Island, Leaf Links, Port Vice City Terminals
    const bayIslands: Array<Array<[number, number]>> = [
      // Prawn Island
      [
        [0.718, 0.365],
        [0.738, 0.365],
        [0.74, 0.388],
        [0.718, 0.388],
      ],
      // Leaf Links Golf Islands
      [
        [0.722, 0.415],
        [0.742, 0.412],
        [0.744, 0.452],
        [0.72, 0.45],
      ],
      // Starfish Island
      [
        [0.716, 0.482],
        [0.742, 0.482],
        [0.744, 0.512],
        [0.716, 0.512],
      ],
      // Quais industriels de Port Vice City (Dodge Island)
      [
        [0.692, 0.578],
        [0.735, 0.582],
        [0.733, 0.602],
        [0.69, 0.598],
      ],
      // Virginia Key / Tequesta
      [
        [0.735, 0.625],
        [0.758, 0.63],
        [0.75, 0.675],
        [0.728, 0.668],
      ],
    ]
    for (const isl of bayIslands) {
      drawDetailedLandmass(ctx, isl, TEX_W, TEX_H, () => 0.75)
    }

    // ARCHIPEL COMPLET DES LEONIDA KEYS (8 îles détaillées jusqu'à Key Lento)
    const keysChain: Array<Array<[number, number]>> = [
      [
        [0.625, 0.725],
        [0.652, 0.72],
        [0.638, 0.765],
        [0.608, 0.77],
      ],
      [
        [0.575, 0.775],
        [0.605, 0.768],
        [0.585, 0.805],
        [0.552, 0.812],
      ],
      [
        [0.505, 0.812],
        [0.542, 0.805],
        [0.522, 0.838],
        [0.482, 0.842],
      ],
      [
        [0.435, 0.835],
        [0.472, 0.832],
        [0.458, 0.86],
        [0.418, 0.862],
      ],
      // Key Lento (avec base aérienne / rues)
      [
        [0.355, 0.848],
        [0.408, 0.845],
        [0.398, 0.878],
        [0.342, 0.88],
      ],
      [
        [0.275, 0.865],
        [0.325, 0.86],
        [0.315, 0.888],
        [0.262, 0.89],
      ],
      [
        [0.21, 0.872],
        [0.248, 0.87],
        [0.24, 0.895],
        [0.202, 0.892],
      ],
    ]
    keysChain.forEach((isl, idx) => {
      drawDetailedLandmass(
        ctx,
        isl,
        TEX_W,
        TEX_H,
        () => 0.74,
        idx === 4
          ? () => drawUrbanStreetGrid(ctx, 0.375 * TEX_W, 0.862 * TEX_H, 60, 30, -0.08, 9, 0.35)
          : undefined,
      )
    })

    // RÉSEAU ROUTIER COMPLET : Autoroutes, Causeways, Routes secondaires & Boucle pointillée
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // Routes secondaires régionales
    ctx.strokeStyle = 'rgba(220, 226, 235, 0.42)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    // Boucle autour de Lake Leonida
    ctx.ellipse(0.522 * TEX_W, 0.39 * TEX_H, 165, 118, 0, 0, Math.PI * 2)
    // Route côtière Nord-Ouest (Port Gellhorn -> Kalaga -> Côte Est)
    ctx.moveTo(0.25 * TEX_W, 0.46 * TEX_H)
    ctx.lineTo(0.21 * TEX_W, 0.38 * TEX_H)
    ctx.lineTo(0.22 * TEX_W, 0.22 * TEX_H)
    ctx.lineTo(0.32 * TEX_W, 0.11 * TEX_H)
    ctx.lineTo(0.58 * TEX_W, 0.12 * TEX_H)
    ctx.lineTo(0.685 * TEX_W, 0.34 * TEX_H)
    // Tamiami Trail (Sud Grassrivers)
    ctx.moveTo(0.68 * TEX_W, 0.56 * TEX_H)
    ctx.lineTo(0.465 * TEX_W, 0.625 * TEX_H)
    ctx.lineTo(0.35 * TEX_W, 0.55 * TEX_H)
    ctx.lineTo(0.255 * TEX_W, 0.46 * TEX_H)
    ctx.stroke()

    // Autoroutes majeures (I-95, I-75 Alligator Alley, Overseas Highway + 4 ponts de Vice Bay)
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)'
    ctx.lineWidth = 2.8
    ctx.beginPath()
    // I-95 Nord -> Sud -> Overseas Hwy sur toutes les îles des Keys
    ctx.moveTo(0.61 * TEX_W, 0.09 * TEX_H)
    ctx.lineTo(0.685 * TEX_W, 0.29 * TEX_H)
    ctx.lineTo(0.685 * TEX_W, 0.435 * TEX_H)
    ctx.lineTo(0.67 * TEX_W, 0.58 * TEX_H)
    ctx.lineTo(0.635 * TEX_W, 0.74 * TEX_H)
    ctx.lineTo(0.58 * TEX_W, 0.79 * TEX_H)
    ctx.lineTo(0.51 * TEX_W, 0.825 * TEX_H)
    ctx.lineTo(0.445 * TEX_W, 0.848 * TEX_H)
    ctx.lineTo(0.375 * TEX_W, 0.862 * TEX_H)
    ctx.lineTo(0.295 * TEX_W, 0.875 * TEX_H)
    ctx.lineTo(0.225 * TEX_W, 0.882 * TEX_H)
    ctx.stroke()

    // Les 4 ponts Causeways reliant Vice City Mainland à Vice Beach
    ctx.lineWidth = 2.2
    ctx.beginPath()
    // Pont Nord (Prawn Island)
    ctx.moveTo(0.69 * TEX_W, 0.375 * TEX_H)
    ctx.lineTo(0.768 * TEX_W, 0.375 * TEX_H)
    // Julia Tuttle Causeway
    ctx.moveTo(0.692 * TEX_W, 0.435 * TEX_H)
    ctx.lineTo(0.775 * TEX_W, 0.435 * TEX_H)
    // MacArthur / Starfish Causeway
    ctx.moveTo(0.688 * TEX_W, 0.498 * TEX_H)
    ctx.lineTo(0.775 * TEX_W, 0.505 * TEX_H)
    // Rickenbacker Bridge
    ctx.moveTo(0.685 * TEX_W, 0.588 * TEX_H)
    ctx.lineTo(0.745 * TEX_W, 0.645 * TEX_H)
    // Autoroute Est-Ouest (Vice City -> Ambrosia -> Port Gellhorn)
    ctx.moveTo(0.685 * TEX_W, 0.435 * TEX_H)
    ctx.lineTo(0.57 * TEX_W, 0.455 * TEX_H)
    ctx.lineTo(0.42 * TEX_W, 0.465 * TEX_H)
    ctx.lineTo(0.255 * TEX_W, 0.46 * TEX_H)
    ctx.stroke()

    // Itinéraire pointillé "The Run" (style Adi)
    ctx.setLineDash([8, 8])
    ctx.lineWidth = 2.2
    ctx.strokeStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(0.772 * TEX_W, 0.565 * TEX_H)
    ctx.lineTo(0.73 * TEX_W, 0.495 * TEX_H)
    ctx.lineTo(0.685 * TEX_W, 0.435 * TEX_H)
    ctx.lineTo(0.52 * TEX_W, 0.39 * TEX_H)
    ctx.lineTo(0.44 * TEX_W, 0.165 * TEX_H)
    ctx.lineTo(0.255 * TEX_W, 0.46 * TEX_H)
    ctx.lineTo(0.465 * TEX_W, 0.625 * TEX_H)
    ctx.lineTo(0.385 * TEX_W, 0.855 * TEX_H)
    ctx.stroke()
    ctx.restore()
  } else {
    // --- CARTE HAUTE PRÉCISION DE GTA V : SAN ANDREAS & LOS SANTOS ---
    const sanAndreasCoast: Array<[number, number]> = [
      [0.425, 0.08], // Paleto Point
      [0.48, 0.085],
      [0.54, 0.105],
      [0.595, 0.145], // Mount Gordo
      [0.62, 0.21],
      [0.64, 0.29],
      [0.662, 0.38],
      [0.672, 0.46], // Palmer-Taylor Power Station
      [0.655, 0.55],
      [0.645, 0.64], // Tataviam Mountains
      [0.635, 0.74], // El Burro Heights
      [0.615, 0.82],
      [0.585, 0.885], // Terminal (Port Est)
      [0.535, 0.895],
      [0.52, 0.84], // Port Channel
      [0.495, 0.885], // Elysian Island
      [0.465, 0.88],
      [0.45, 0.84],
      [0.435, 0.885], // LSIA Peninsula
      [0.385, 0.875],
      [0.375, 0.82],
      [0.382, 0.76], // Vespucci Beach
      [0.355, 0.695], // Del Perro
      [0.305, 0.655], // Pacific Bluffs / Chumash
      [0.282, 0.58],
      [0.278, 0.50],
      [0.295, 0.435], // Fort Zancudo Coast
      [0.33, 0.36],
      [0.345, 0.27], // Raton Canyon Mouth
      [0.365, 0.18],
      [0.392, 0.115],
    ]

    drawDetailedLandmass(
      ctx,
      sanAndreasCoast,
      TEX_W,
      TEX_H,
      (nx, ny) => {
        const dLS = Math.exp(-((nx - 0.50) ** 2 + (ny - 0.74) ** 2) / 0.012) * 0.92
        const dChiliad = Math.exp(-((nx - 0.485) ** 2 + (ny - 0.185) ** 2) / 0.011) * 0.85
        const dJosiah = Math.exp(-((nx - 0.40) ** 2 + (ny - 0.39) ** 2) / 0.006) * 0.72
        const dTataviam = Math.exp(-((nx - 0.60) ** 2 + (ny - 0.63) ** 2) / 0.007) * 0.68
        const dSandy = Math.exp(-((nx - 0.565) ** 2 + (ny - 0.395) ** 2) / 0.005) * 0.58
        return Math.max(dLS, dChiliad, dJosiah, dTataviam, dSandy, 0.12)
      },
      () => {
        // 1. Vrai quadrillage urbain de Los Santos (Downtown, South LS, Rockford, Vespucci, Vinewood)
        drawUrbanStreetGrid(ctx, 0.51 * TEX_W, 0.74 * TEX_H, 235, 175, -0.04, 10, 0.38)
        drawUrbanStreetGrid(ctx, 0.42 * TEX_W, 0.72 * TEX_H, 115, 110, -0.22, 10, 0.34)
        drawUrbanStreetGrid(ctx, 0.53 * TEX_W, 0.63 * TEX_H, 130, 75, 0.05, 12, 0.28)
        // Sandy Shores + Grapeseed + Paleto Bay grids
        drawUrbanStreetGrid(ctx, 0.57 * TEX_W, 0.40 * TEX_H, 75, 45, -0.08, 11, 0.3)
        drawUrbanStreetGrid(ctx, 0.555 * TEX_W, 0.29 * TEX_H, 65, 50, 0.0, 14, 0.25)
        drawUrbanStreetGrid(ctx, 0.425 * TEX_W, 0.118 * TEX_H, 68, 42, -0.25, 10, 0.32)

        // 2. Courbes d'altitude topographiques (Mount Chiliad, Mount Josiah, Mount Gordo, Vinewood Hills, Tataviam)
        drawTopographicContours(ctx, 0.485 * TEX_W, 0.185 * TEX_H, 210, 125, 8, 2.1)
        drawTopographicContours(ctx, 0.395 * TEX_W, 0.385 * TEX_H, 130, 80, 6, 4.3)
        drawTopographicContours(ctx, 0.585 * TEX_W, 0.175 * TEX_H, 105, 75, 5, 1.1)
        drawTopographicContours(ctx, 0.48 * TEX_W, 0.56 * TEX_H, 220, 65, 5, 3.7)
        drawTopographicContours(ctx, 0.605 * TEX_W, 0.62 * TEX_H, 110, 95, 5, 0.8)

        // 3. Cassidy Creek (Raton Canyon) & Zancudo River + LS Storm Drain Canal
        ctx.save()
        ctx.strokeStyle = '#15171a'
        ctx.lineWidth = 5
        ctx.beginPath()
        // Raton Canyon -> Océan Ouest
        ctx.moveTo(0.465 * TEX_W, 0.34 * TEX_H)
        ctx.bezierCurveTo(
          0.42 * TEX_W,
          0.31 * TEX_H,
          0.38 * TEX_W,
          0.29 * TEX_H,
          0.34 * TEX_W,
          0.27 * TEX_H,
        )
        // Zancudo River -> Lago Zancudo
        ctx.moveTo(0.465 * TEX_W, 0.41 * TEX_H)
        ctx.bezierCurveTo(
          0.41 * TEX_W,
          0.44 * TEX_H,
          0.36 * TEX_W,
          0.46 * TEX_H,
          0.30 * TEX_W,
          0.45 * TEX_H,
        )
        // Canal de Los Santos (LS River)
        ctx.moveTo(0.555 * TEX_W, 0.61 * TEX_H)
        ctx.lineTo(0.545 * TEX_W, 0.74 * TEX_H)
        ctx.lineTo(0.535 * TEX_W, 0.86 * TEX_H)
        ctx.stroke()

        ctx.strokeStyle = 'rgba(225, 230, 238, 0.45)'
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.restore()

        // 4. Pistes d'aéroports : LSIA, Fort Zancudo & Sandy Shores Airfield
        drawAirportRunways(ctx, 0.415 * TEX_W, 0.855 * TEX_H, 1.15)
        drawAirportRunways(ctx, 0.335 * TEX_W, 0.445 * TEX_H, 0.82)
        drawAirportRunways(ctx, 0.568 * TEX_W, 0.418 * TEX_H, 0.65)
      },
    )

    // ALAMO SEA & VINEWOOD RESERVOIR (Land Act Dam)
    ctx.save()
    ctx.beginPath()
    const alamoPts: Array<[number, number]> = [
      [0.455, 0.355],
      [0.505, 0.335],
      [0.555, 0.35],
      [0.565, 0.385],
      [0.535, 0.415],
      [0.48, 0.415],
      [0.452, 0.39],
    ]
    alamoPts.forEach(([nx, ny], i) => {
      if (i === 0) ctx.moveTo(nx * TEX_W, ny * TEX_H)
      else ctx.lineTo(nx * TEX_W, ny * TEX_H)
    })
    ctx.closePath()
    ctx.fillStyle = '#15171a'
    ctx.fill()
    ctx.strokeStyle = 'rgba(230, 234, 240, 0.74)'
    ctx.lineWidth = 1.9
    ctx.stroke()
    ctx.restore()

    // Réseau Autoroutier GTA V (Great Ocean Hwy, Senora Fwy, Los Santos Fwy, Del Perro Fwy, Route 68)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // Route 68 + Joshua Road + Canyon roads
    ctx.strokeStyle = 'rgba(220, 226, 235, 0.48)'
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.moveTo(0.31 * TEX_W, 0.53 * TEX_H)
    ctx.lineTo(0.45 * TEX_W, 0.48 * TEX_H)
    ctx.lineTo(0.58 * TEX_W, 0.47 * TEX_H)
    ctx.lineTo(0.64 * TEX_W, 0.46 * TEX_H)
    // Vinewood Hills winding roads
    ctx.moveTo(0.42 * TEX_W, 0.65 * TEX_H)
    ctx.bezierCurveTo(
      0.46 * TEX_W,
      0.55 * TEX_H,
      0.52 * TEX_W,
      0.55 * TEX_H,
      0.56 * TEX_W,
      0.62 * TEX_H,
    )
    ctx.stroke()

    // Autoroutes principales blanches
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)'
    ctx.lineWidth = 2.8
    ctx.beginPath()
    // Boucle complète Great Ocean Hwy (Ouest) + Senora Fwy (Est)
    ctx.moveTo(0.515 * TEX_W, 0.725 * TEX_H)
    ctx.lineTo(0.415 * TEX_W, 0.84 * TEX_H)
    ctx.lineTo(0.385 * TEX_W, 0.745 * TEX_H)
    ctx.lineTo(0.305 * TEX_W, 0.64 * TEX_H)
    ctx.lineTo(0.295 * TEX_W, 0.46 * TEX_H)
    ctx.lineTo(0.36 * TEX_W, 0.23 * TEX_H)
    ctx.lineTo(0.425 * TEX_W, 0.115 * TEX_H)
    ctx.lineTo(0.545 * TEX_W, 0.135 * TEX_H)
    ctx.lineTo(0.595 * TEX_W, 0.29 * TEX_H)
    ctx.lineTo(0.625 * TEX_W, 0.46 * TEX_H)
    ctx.lineTo(0.585 * TEX_W, 0.63 * TEX_H)
    ctx.lineTo(0.56 * TEX_W, 0.74 * TEX_H)
    ctx.lineTo(0.545 * TEX_W, 0.875 * TEX_H)
    ctx.lineTo(0.42 * TEX_W, 0.86 * TEX_H)
    ctx.stroke()

    // Del Perro Fwy + Olympic Fwy
    ctx.lineWidth = 2.3
    ctx.beginPath()
    ctx.moveTo(0.36 * TEX_W, 0.70 * TEX_H)
    ctx.lineTo(0.585 * TEX_W, 0.715 * TEX_H)
    ctx.moveTo(0.515 * TEX_W, 0.64 * TEX_H)
    ctx.lineTo(0.515 * TEX_W, 0.86 * TEX_H)
    ctx.stroke()

    // Itinéraire pointillé "The Tour"
    ctx.setLineDash([8, 8])
    ctx.lineWidth = 2.2
    ctx.strokeStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(0.385 * TEX_W, 0.745 * TEX_H)
    ctx.lineTo(0.515 * TEX_W, 0.725 * TEX_H)
    ctx.lineTo(0.535 * TEX_W, 0.585 * TEX_H)
    ctx.lineTo(0.565 * TEX_W, 0.395 * TEX_H)
    ctx.lineTo(0.485 * TEX_W, 0.185 * TEX_H)
    ctx.lineTo(0.425 * TEX_W, 0.115 * TEX_H)
    ctx.stroke()
    ctx.restore()
  }

  // 2. POINTS D'INTÉRÊT ET TEXTES FINS ÉCHELLE CARTOGRAPHIQUE (petits et nets comme sur la vidéo d'Adi !)
  ctx.save()
  ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.textBaseline = 'middle'

  for (const loc of cfg.locations) {
    const px = loc.uvX * TEX_W
    const py = loc.uvY * TEX_H

    // Petit marqueur point blanc précis
    ctx.fillStyle = '#18191c'
    ctx.beginPath()
    ctx.arc(px, py, 6.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(px, py, 4.5, 0, Math.PI * 2)
    ctx.fill()

    // Halo sombre léger derrière le texte pour une lisibilité nette même sur les grilles de rues
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(20, 21, 24, 0.88)'
    ctx.strokeText(loc.name, px + 12, py)

    ctx.fillStyle = 'rgba(242, 245, 249, 0.94)'
    ctx.fillText(loc.name, px + 12, py)
  }
  ctx.restore()

  // 3. BOUSSOLE NORD DISCRÈTE EN HAUT À DROITE
  ctx.save()
  const compX = TEX_W - 115
  const compY = 105
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(compX, compY + 12)
  ctx.lineTo(compX, compY - 14)
  ctx.lineTo(compX - 5.5, compY - 4)
  ctx.moveTo(compX, compY - 14)
  ctx.lineTo(compX + 5.5, compY - 4)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('N', compX, compY + 30)
  ctx.restore()

  // 4. CARTOUCHE TITRE & ÉCHELLE EN BAS À GAUCHE (taille fine et élégante)
  ctx.save()
  const baseLeft = 95
  const baseBottom = TEX_H - 85
  ctx.fillStyle = '#f4f6f8'
  ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText(cfg.title, baseLeft, baseBottom - 56)

  ctx.fillStyle = 'rgba(195, 202, 212, 0.65)'
  ctx.font = '400 19px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText(cfg.subtitle, baseLeft, baseBottom - 26)

  ctx.strokeStyle = 'rgba(195, 202, 212, 0.55)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(baseLeft, baseBottom + 2)
  ctx.lineTo(baseLeft, baseBottom + 10)
  ctx.lineTo(baseLeft + 115, baseBottom + 10)
  ctx.lineTo(baseLeft + 115, baseBottom + 2)
  ctx.moveTo(baseLeft + 57.5, baseBottom + 5)
  ctx.lineTo(baseLeft + 57.5, baseBottom + 10)
  ctx.stroke()

  ctx.font = '400 15px -apple-system, BlinkMacSystemFont, "Inter", monospace'
  ctx.fillText(cfg.scaleLabel, baseLeft, baseBottom + 28)
  ctx.restore()

  applyFabricTextureAndCreases(ctx, TEX_W, TEX_H)
  return canvas
}

/**
 * Génère la texture VERSO haute résolution (2800x1866)
 */
export function buildBackMapCanvas(edition: MapEdition): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = TEX_W
  canvas.height = TEX_H
  const ctx = canvas.getContext('2d')!
  const cfg = GTA_MAPS[edition]

  ctx.fillStyle = '#1b1c1f'
  ctx.fillRect(0, 0, TEX_W, TEX_H)

  const panelW = TEX_W / 3
  const panelH = TEX_H / 2

  // PANNEAU GAUCHE (col=0) : "Good to know" & "Sun"
  ctx.save()
  const gx = 95
  const gy = 175
  ctx.fillStyle = '#f3f4f6'
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText('Good to know', gx, gy)

  ctx.fillStyle = 'rgba(205, 210, 218, 0.74)'
  ctx.font = '400 23px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  cfg.goodToKnowLines.forEach((line, idx) => {
    ctx.fillText(line, gx, gy + 56 + idx * 42)
  })

  const sy = panelH + 175
  ctx.fillStyle = '#f3f4f6'
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText('Sun', gx, sy)

  ctx.font = '400 22px "SF Mono", Menlo, monospace'
  cfg.sunSchedule.forEach((item, idx) => {
    const rowY = sy + 58 + idx * 40
    ctx.fillStyle = 'rgba(175, 182, 190, 0.65)'
    ctx.fillText(item.day, gx, rowY)
    ctx.fillStyle = 'rgba(230, 234, 240, 0.88)'
    ctx.fillText(item.rise, gx + 125, rowY)
    ctx.fillText(item.set, gx + 260, rowY)
  })
  ctx.fillStyle = 'rgba(160, 168, 178, 0.52)'
  ctx.font = '400 20px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText('Rise and set, clear skies permitting.', gx, sy + 245)
  ctx.restore()

  // PANNEAU CENTRAL (col=1) : "Key" (haut) & "The run / The tour" (bas)
  ctx.save()
  const kx = panelW + 100
  const ky = 210
  ctx.fillStyle = '#f3f4f6'
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText('Key', kx, ky)

  const legendItems = [
    { label: 'The route', type: 'dashed' },
    { label: 'District / Safehouse', type: 'dot' },
    { label: 'Lagoon / Bay', type: 'ring' },
    { label: 'Contours, 50 m', type: 'wave' },
    { label: 'Street grid & Parks', type: 'dots' },
    { label: 'Low to high density', type: 'matrix' },
  ]

  legendItems.forEach((it, idx) => {
    const ly = ky + 62 + idx * 46
    ctx.strokeStyle = 'rgba(235, 238, 242, 0.85)'
    ctx.fillStyle = 'rgba(235, 238, 242, 0.85)'
    ctx.lineWidth = 2.2

    if (it.type === 'dashed') {
      ctx.save()
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(kx, ly - 6)
      ctx.lineTo(kx + 44, ly - 6)
      ctx.stroke()
      ctx.restore()
    } else if (it.type === 'dot') {
      ctx.beginPath()
      ctx.arc(kx + 22, ly - 6, 5.5, 0, Math.PI * 2)
      ctx.fill()
    } else if (it.type === 'ring') {
      ctx.beginPath()
      ctx.arc(kx + 22, ly - 6, 6, 0, Math.PI * 2)
      ctx.stroke()
    } else if (it.type === 'wave') {
      ctx.beginPath()
      ctx.moveTo(kx, ly - 4)
      ctx.quadraticCurveTo(kx + 11, ly - 13, kx + 22, ly - 5)
      ctx.quadraticCurveTo(kx + 33, ly + 3, kx + 44, ly - 6)
      ctx.stroke()
    } else if (it.type === 'dots') {
      for (let dx = 0; dx < 42; dx += 10) {
        for (let dy = -11; dy <= 0; dy += 8) {
          ctx.fillRect(kx + dx, ly + dy, 2.2, 2.2)
        }
      }
    } else if (it.type === 'matrix') {
      for (let dx = 0; dx < 42; dx += 8) {
        for (let dy = -12; dy <= 1; dy += 7) {
          const s = 1.4 + (dx / 42) * 3.2
          ctx.fillRect(kx + dx, ly + dy, s, s)
        }
      }
    }

    ctx.fillStyle = 'rgba(205, 210, 218, 0.76)'
    ctx.font = '400 23px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
    ctx.fillText(it.label, kx + 72, ly + 2)
  })

  const wx = panelW + 100
  const wy = panelH + 225
  ctx.fillStyle = '#f3f4f6'
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText(cfg.walkTitle, wx, wy)

  ctx.fillStyle = 'rgba(205, 210, 218, 0.74)'
  ctx.font = '400 23px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  cfg.walkLines.forEach((line, idx) => {
    ctx.fillText(line, wx, wy + 58 + idx * 42)
  })
  ctx.restore()

  // PANNEAU DROIT HAUT (col=2, row=0)
  ctx.save()
  const rx = panelW * 2 + 95
  const ry = 210
  ctx.fillStyle = '#f3f4f6'
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText('Counties', rx, ry)

  const counties =
    edition === 'gta6'
      ? [
          'Vice-Dale · Urban Southeast',
          'Mariana · Leonida Keys Archipelago',
          'Kelly · Gulf Coast & Gellhorn',
          'Lummox · Mount Kalaga North',
        ]
      : [
          'Los Santos County · Metro South',
          'Blaine County · Alamo & Desert',
          'Mount Chiliad Wilderness',
          'Paleto Cove · Northern Coast',
        ]

  ctx.fillStyle = 'rgba(205, 210, 218, 0.74)'
  ctx.font = '400 23px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  counties.forEach((c, idx) => {
    ctx.fillText(c, rx, ry + 58 + idx * 42)
  })
  ctx.restore()

  // PANNEAU COUVERTURE PLIÉE (col=2, row=1)
  ctx.save()
  const cx = panelW * 2
  const cy = panelH

  ctx.fillStyle = '#242629'
  ctx.fillRect(cx + 24, cy + 24, panelW - 48, 195)
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(cx + 24, cy + 219)
  ctx.lineTo(cx + panelW - 24, cy + 219)
  ctx.stroke()

  const artCenterX = cx + panelW * 0.5
  const artCenterY = cy + panelH * 0.52
  for (let dy = -125; dy <= 125; dy += 11) {
    for (let dx = -145; dx <= 145; dx += 11) {
      const nx = dx / 145
      const ny = dy / 125
      const shape =
        edition === 'gta6'
          ? (nx > -0.3 && nx < 0.55 && ny > -0.8 && ny < 0.55) ||
            (nx > -0.65 &&
              nx < 0.2 &&
              ny >= 0.55 &&
              ny < 0.85 &&
              Math.abs(ny - (0.65 - nx * 0.25)) < 0.16) ||
            (nx > -0.75 && nx <= -0.3 && ny > -0.7 && ny < -0.25)
          : nx * nx * 1.3 + ny * ny * 0.9 < 0.68

      if (shape) {
        const hole =
          Math.sin(nx * 5.2 + ny * 3.4) > 0.45 && Math.abs(nx) < 0.25
        if (!hole) {
          const s = 3.0 + Math.cos(nx * 4) * 1.3
          ctx.fillStyle = 'rgba(230, 234, 240, 0.72)'
          ctx.fillRect(artCenterX + dx, artCenterY + dy, s, s)
        }
      }
    }
  }

  ctx.fillStyle = '#f5f7fa'
  ctx.font = '600 38px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText(cfg.title, cx + 72, cy + panelH - 120)

  ctx.fillStyle = 'rgba(195, 202, 210, 0.65)'
  ctx.font = '400 23px -apple-system, BlinkMacSystemFont, "Inter", sans-serif'
  ctx.fillText(cfg.subtitle, cx + 72, cy + panelH - 76)
  ctx.restore()

  applyFabricTextureAndCreases(ctx, TEX_W, TEX_H)
  return canvas
}
