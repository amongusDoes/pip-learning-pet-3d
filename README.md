# Terra Pixel

A living **2:1 isometric pixel-art Earth sandbox** where you shape terrain, guide humans and wildlife, command weather, and watch civilization progress through **5 Eras** — crafted with the [`nb3-pixel-scene-craft`](https://github.com/cayden970207/nb3-pixel-scene-craft) V6.2 studio pipeline.

## Play
Open `index.html` over any static server (or enable GitHub Pages at `https://amongusdoes.github.io/terra-pixel/`). Works on desktop and mobile.

## What's Inside
- **Earth Valley Diorama (`640×360` logical pixel grid, `2:1` isometric `30°` camera)**:
  - Snow-capped alpine mountain ridge & cascading waterfall feeding a winding turquoise river
  - Natural stone ford crossing & cool-grey limestone village plateau (`R - B = 8.75`, `Δ = 1.38` for clean real-time lighting)
  - Arid sandstone desert terrace with canyon mesa
  - Coastal golden sandy beach opening into a deep ocean bay
- **Route A `2.5D` Dynamic Sprites (`1:1` hand-pixeled with `#241d22` / `#19321f` 1px dark outlines)**:
  - Trees & flora: Oak, Pine, Autumn Maple, Palm, Cactus, Berry Bush, Ore Rocks, Boulders (with subtle wind sway and canopy X-Ray transparency when actors walk behind them!)
  - Humans: Gatherers, Builders, Farmers & Explorers with autonomous jobs, needs, wood/food/stone/ore collection, and auto-building
  - Animals: Deer, Sheep, Rabbits, Wolves, soaring Birds & river Fish
- **5 Progression Eras**:
  1. **Era 1 · Dawn** — Campfire, tents & foraging
  2. **Era 2 · Timber Village** — Timber huts, wheat farms & coastal sailboat
  3. **Era 3 · Stone Valley** — Stone cottages & spinning windmill
  4. **Era 4 · Trade Town** — Market stall & wooden harbor dock
  5. **Era 5 · Solar Harbor** — Coastal lighthouse (with rotating night beam!) & clean solar homes
- **God Controls**:
  - **Inspect**: Click any human, animal, tree, or building to inspect stats
  - **Spawn**: Humans, Deer, Sheep, Rabbits, Wolves, Birds, Trees, Berry Bushes & Ore
  - **Sculpt Terrain**: Grass, Water, Stone Path, Sand, Snow (updates live walkability!)
  - **Build**: Place Campfires, Tents, Huts, Farms, Cottages, Windmills, Markets, Solar Homes & Lighthouses
  - **Weather & Powers**: Day/Night cycle, Rain, Snow, Thunderstorm, Harvest Blessing, Lightning & Meteor strikes

## Controls
- **Click / Tap**: Use active tool
- **Drag (Terrain tool)**: Paint terrain seamlessly
- **Mouse Wheel / `+` `-`**: Zoom
- **Shift+Drag / Right-Drag / `WASD` / Arrows**: Pan
- **`Space`**: Pause / Resume · **`1` `2` `4`**: Speed · **`R`**: Reset camera · **`Esc`**: Inspect mode

## Asset Pipeline
All base environment maps and runtime metadata live in `assets/`:
- `assets/earth_master.png` — V6.2 `640×360` master (5 NB3-forged `5.25×` Domino tiles `C0`–`T4` + seam-locked corner completion `T5`–`T8`)
- `assets/earth_water_mask.png` & `assets/earth_underbed.png` — synced water mask & underbed built with `water_25d_utils.py`
- `assets/earth_walk_nav.png` — SDF walkability field (`encode_walk_sdf`)
- `assets/scene_meta.json` — Route A tree pit anchors, build plots & ford coordinates
- `assets/sprites_atlas.png` & `assets/sprites_manifest.json` — packed 32-sprite `1:1` atlas

Built to be lightweight (**~624 KB** total assets) and zero-build for instant static hosting.
