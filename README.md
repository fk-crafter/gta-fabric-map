# GTA Fabric Map (`FabricMap`)

3D foldable fabric touring map for **Grand Theft Auto VI (State of Leonida & Vice City)** and **Grand Theft Auto V (Los Santos & San Andreas)**, built with **Three.js (WebGL)**, **TanStack Start**, **TypeScript**, and **Tailwind CSS v4**.

## Features
- **2-Stage 3D Unfolding & Folding**: Unfolds vertically first (revealing printed back-side legend & route notes), then opens left and right wings into a flat touring map.
- **Real-time Verlet Cloth Physics**: Grab and pull any edge or corner of the unfolded map to peel, wrinkle, and fold the soft woven fabric mesh at 60 FPS.
- **Detailed Cartography (`2800×1866`)**: Street grids, highways, causeways, airport runways, islands, braided swamp channels, and topographic elevation contours.
- **Free-roaming Live Location Pin**: Drag or place the pin anywhere with zero snap-jumping and real-time zone/distance telemetry, plus optional scroll-to-zoom.

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
