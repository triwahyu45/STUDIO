# Procedural 3D Three.js + Remotion / Playwright Styles (19+ Presets)

Production blueprints for rendering 60fps/30fps procedural 3D shorts (9:16 `1080×1920` or 16:9 `1920×1080`) locally using **Three.js** inside **Remotion** (`@remotion/three`) or **Playwright WebGL** + **FFmpeg**, without diffusion models.

---

## 1. Exploded Hardware & Architectural Cutaways

| Preset | Scene & Lighting Rig | Geometry, Materials & Animation | HUD & Typography |
| :--- | :--- | :--- | :--- |
| **PRECISION** | Studio off-white (`#E8E8E6`), soft `RectAreaLight` + hemisphere fill | High-detail PBR exploded hardware stack (`MeshStandardMaterial` matte/anodized metal) separating vertically along Y-axis with smooth spring | Thin hairline `#71717A` leader lines + uppercase tracked micro-specs (`01 SEAMLESS DESIGN`) |
| **BONGKAR** | Pure bright white studio (`#F8FAFC`), soft ground contact shadow | Exploded mechanical parts (frame, engine, wheels, fairing) fanning out in 3D space with gentle hover oscillation | Bold top title (`BONGKAR`) + italic sub-label + bottom dark caption |
| **TIMEFORGE** | Clean light gradient (`#F1F5F9`→`#E2E8F0`), crisp key light | Sleek 3D device/product rotating and morphing across eras over a curved bottom timeline dial | Giant year (`2026`) + circular UI dial + bottom arc timeline (`1990..2026`) |
| **INNERWORKS** | Bright isometric architectural studio (`#F1F5F9`) | Cutaway multi-floor shaft/machine with animated elevator car, pulleys, cables, and gears | Clean top pill indicator (`LANTAI 3`) + crisp technical arrows |
| **BEDAH** | Natural daylight directional sun + soft sky fill | 3D cross-section building sitting atop multi-layered soil/rock subsurface cutaway (`#78350F` / `#451A03`) | Clean lower-third narration subtitle |
| **BUILDFORGE** | Soft daylight architectural viz | Procedural house assembly: foundation → columns → walls → glass → roof snapping into place with spring bounce | Minimal top-left chapter tag (`04 RUMAH HIDUP`) |
| **STUDIO-BENCH** | Persistent moody dark virtual studio set (`#11151C` concrete/walnut desk, practical desk lamp, wall monitor), focused top softbox key + rim light + shallow DoF (`f/2.8` bokeh) — reuse 1 set and swap only the hero prop per video | Deterministic PBR cutaway/macro 3D props (anisotropic metal, matte rubber, cooling fins, tubular spaceframe, tangible unit-analogy objects like marbles on a ruler) + in-world 2D charts mapped to studio screens; smooth dolly-in, low-angle orbit, and top-down schematic cuts | 3D-tracked dark frosted callout pins (`rgba(15,20,28,0.85)`) with `#38BDF8` cyan / `#F59E0B` amber anchor dot + thin vertical leader line + micro gray source citation + 1–2 keyword-highlighted bottom subtitles |
| **SIM-GRID** | High-contrast dark neon blueprint grid floor (glowing cyan/blue axes) or persistent workshop workbench (pegboard + wood desk + desk lamp), `60.0 fps` WebGL/R3F + `UnrealBloomPass` emissive highlights & crisp shadow maps | **Physics-First Data-Driven Motion**: compute exact trajectories, 500 Hz RK4 ODEs, kinematic linkages, A* costmaps, or CNN convolution maps in `Python + NumPy`, export frame-locked JSON (`1/60s`), and drive Three.js `InstancedMesh` voxels/meshes deterministically (never fake physics with generic `easeInOut`) | Crisp LaTeX equations (`tan(theta) ~ a/g`, PID), per-cell numeric overlays (`0–255`, `g/h`), live waveform/quaternion HUD, and centered 1-line bold subtitles with green/blue active-word highlights |

---

## 2. Voxel, HD-2D & Miniature Worlds

| Preset | Scene & Lighting Rig | Geometry, Materials & Animation | HUD & Typography |
| :--- | :--- | :--- | :--- |
| **VOXELVERSE** | Cozy interior: warm `PointLight` desk lamp (`#F59E0B`) + cool ambient fill | Blocky voxel character + room props (`BoxGeometry` grid) with subtle breathing/head-turn animation | Optional glowing monitor code screen + cinematic shadow depth |
| **PIXELSTORY** | Octopath-inspired HD-2D: warm golden `PointLight` + radial bloom + tilt-shift DoF | Crisp 2D pixel-art character sprite (`NearestFilter`, billboarded plane) inside a rich 3D lit wood/stone room | Warm glowing floating orb particles + soft vignette |
| **WORLDFORGE-ROMA** | Golden-hour directional sun (`#FDBA74`) + crisp `PCFSoftShadowMap` | Procedural `InstancedMesh` classical terracotta-roof city grid + marble forum columns + slow aerial dolly/orbit | Bold wide-tracked white uppercase title (`R O M A`) |
| **WORLDFORGE-MARS** | Rusty Martian sun + atmospheric orange-red fog (`#9A3412`) | Procedural sci-fi geodesic habitat domes, pressurized tubes, solar arrays, and red terrain heightmap | Clean aerial orbit camera over dusty surface |
| **NEGERI** | Bright daylight isometric orthocam | Low-poly green terrain tiles, miniature houses, roads, and trees popping up sequentially | Floating white rounded HUD card (`POPULASI 12.029 warga`) + top day pill (`HARI 1`) |
| **VOXEL-TERMINAL SPLIT** | Split-screen dark terminal (`#0B0F14`) + crisp isometric pastel/clay 3D voxel stage | Top/bottom or left/right split: animated CLI/code typewriter with syntax-highlighted output synced to an isometric 3D voxel/clay miniature scene reacting to each command | Monospace status pill (`EXEC 01`) + subtle scanline/cursor pulse (`> _`) |

---

## 3. Tactile Diorama & Silhouette

| Preset | Scene & Lighting Rig | Geometry, Materials & Animation | HUD & Typography |
| :--- | :--- | :--- | :--- |
| **PAPERWORLD** | Multi-plane diorama stage with warm glowing inner window (`#FDE047`) + rim shadow | Layered paper-cutout planes (`DoubleSide`, subtle paper bump texture) + hanging string stars/moon swaying gently | Soft depth-of-field + cozy fairy-tale atmosphere |
| **STORYBOOK** | Warm nursery spotlight | Stitched felt/fabric texture planes (`roughness: 0.95`) with visible dashed stitch borders + cute cutout character | Flat storybook framing + warm saturated primary colors |
| **CHRONICLE** | Dramatic backlit volcanic orange-red sky (`#C2410C`→`#7C2D12`) | Pitch-black 3D foreground silhouettes (palm trees, figures, mountain) + glowing purple/white lightning & ash particles | Clean uppercase header (`KERAJAAN TAMBORA`) + crisp lower subtitle |

---

## 4. 3D Stylized Character Comedy / Drama & Cel-Shaded Comic

| Preset | Scene & Lighting Rig | Geometry, Materials & Animation | HUD & Typography |
| :--- | :--- | :--- | :--- |
| **CHARACTERFLOW** | Bright studio 3-point lighting | Smooth matte-clay capsule/sphere 3D characters (`roughness: 0.7`) + animated floating white thought-bubble | Clean pill dialogue/thought bubble above character |
| **CINESTORY** | Moody dramatic 3-point rim + cool fill | Close-up expressive 3D character storytelling with subtle eye/head micro-motion & shallow DoF | High-contrast yellow-on-dark highlighted subtitle (`Damar terdiam.`) |
| **NEKAT** | Bright saturated comedy lighting | Chubby stylized 3D character driving/reacting inside crowded chaotic scene (e.g. dozens of instanced cats) | Top-center dark pill counter (`KUCING 1.024`) + bold outlined subtitle |
| **CERDIK** | Warm indoor key light + soft shadow | 2D/3D cel-shaded flat-face character with crisp black ink outlines (directly compatible with `cartoon-3d-short` skill) | Bold clean centered white subtitle |
| **PANELVERSE** | Flat comic page lighting (`#F5EFE0` paper) | Animated 3-panel vertical comic strip with speedline sunbursts (`#EF4444`/`#FACC15`) & panel-by-panel reveal | Crisp black comic panel borders (`4px solid #09090B`) |
| **TIPIKAL** | Bright cel-shaded street scene | Bold black-outlined cel-shaded characters on scooter/street + animated white comic speech bubbles | Top dual-color banner (`TIPE-TIPE PENGENDARA MOTOR`) |
| **ZACK-EXPLAINER** | Clean soft-studio blue/neutral backdrop, soft key + rim light, zero-cut continuous macro camera move (wide → macro interior payoff → pull back) | Pick-from-`KURA` stylized matte-clay character + cutaway anatomy/mechanics (`stylized_human_rig`, `piston_engine_cutaway`, CC0 `.glb`); build missing props procedurally in Three.js (`~30 min` render, no Blender) | Minimal or zero text on screen + calm single narrator (`Question -> What happens inside? -> Visual payoff -> Back to start`) |
| **PIXEL-8BIT** | Retro 8-bit `1080×1920` dark arcade stage with crisp `NearestFilter` / `image-rendering: pixelated` sprites | 2D pixel-art characters & `KURA` `pixel_8bit_voxel_prop` 3D voxel extrusions animated on quantized 12fps/15fps stepped motion | Retro RPG dialog HUD boxes, pixel health/progress bars, punchy captions, & `SONIC` / `earshot` chiptune SFX |

---

## 5. Three.js r186+ Anti-Hallucination Guardrails (`cloudai-x/threejs-skills`)

When generating procedural 3D scenes with modern **Three.js (`r186+`)**, **React Three Fiber (`9.8+`)**, and **drei (`10.7+`)**, avoid outdated r160 APIs:
- **Environment Maps**: Use `HDRLoader` (replaces deprecated `RGBELoader`).
- **Frame Timing**: Use `Timer` (replaces `Clock` for deterministic/clean delta timing).
- **Post-Processing**: Use `RenderPipeline` (replaces legacy `PostProcessing` / `EffectComposer` patterns).
- **Renderer**: WebGL 1 support is removed; target `WebGLRenderer` (WebGL 2) or `WebGPURenderer` with **TSL (Three Shading Language)** for custom shaders/materials.
- **High-Count Instancing**: Use `BatchedMesh` / `InstancedMesh` for cityscapes (`WORLDFORGE-ROMA`, `WORLDFORGE-MARS`) and crowd/prop scenes (`NEKAT`) to keep 60fps render times fast.

---

## 6. Persistent 3D Studio & Blender Cycles/EEVEE Hybrid Option

When an explainer requires photorealistic macro PBR (anisotropic brushed copper/metal, realistic bokeh DoF, path-traced roughness) beyond fast WebGL:
1. Model mechanical or cutaway hero props parametrically in `FORGE` (FreeCAD STEP/OBJ/glTF).
2. Render in Blender Cycles/EEVEE (`blender-creation`) inside **1 reusable persistent studio `.blend` set** (swapping only the hero prop per episode).
3. Composite 2D HUD callout pins, data charts, and `-14 LUFS` VO (`110–125 WPM`) via Remotion/FFmpeg.

---

## 7. Physics-First Simulation Pipeline (`Python/NumPy -> JSON -> 60fps Three.js/Remotion`)

1. Run real physics or algorithm simulation in `Python + NumPy` (`500 Hz` RK4 ODE, Smac-2D A* pop-by-pop log, linkage circle-intersection solver, or CNN pixel kernel) and downsample state snapshots to `60 fps` JSON.
2. Import JSON into Remotion + Three.js (`@remotion/three`) or Playwright WebGL to drive meshes, `InstancedMesh` voxel grids, glowing paths, and HUD readouts deterministically frame-by-frame.
3. Pair with dense technical VO (`185–240 WPM`) and mechanical SFX mastered to `-14.4 LUFS`.

## 8. Verify physical contacts in 3D explainers

- For a planar range sensor, parent the aperture and guides to the rigid body. Cast in the local scan plane, transform each direction to world space and stop at the nearest surface. A bounding box can give an early return on a sloped face. Cache mesh sections only while the plane and obstacles stay fixed. Derive the displayed distance from the same hits and label slow, colored sweeps as illustrations.
- Cross-check each sampled direction against an independent mesh raycast at every relevant timestamp. Compare guide endpoints in world units. Keep guide geometry out of chassis bounds and measure clearance from the vehicle edge separately from sensor distance.
- For a skinned walk, seek the clip at absolute time, update the rig with `updateMatrixWorld(true)`, sample deformed sole vertices with `getVertexPosition` in world space and use the surface height under each vertex. Reapply the matrix update after moving the root so the inverse bind transform is current. Check foot clearance and moving panels throughout the crossing.
- Test a tool tip against its target in the same coordinate system before showing a contact effect. Inspect first and last frames of each camera cut for walls between the lens and the subject. Save the geometry checks alongside the decoded video inspection.
- For a walk that crosses a doorway, measure stride length against root translation. With a procedural gait, move the stance ankle backward in the character frame at the same speed as the root advances, then use a two-link leg solve to reach that ankle and clear the floor during the swing. If the character moves along negative Z, the stance target must move toward positive Z relative to the root. Verify this sign in world coordinates and review the crossing for sliding feet and abrupt knee motion.
- In a technical montage, reuse the same model for a part on the printer bed, the finished part on the bench, and the installed part. Match the teardown, bench close-up and functional shot to the same device family. Keep text styling scoped to the layers named by the user.
- When a procedural walk still looks stiff, use a licensed human motion capture take. Transfer the measured joint directions in the target skeleton's parent space and preserve the captured root movement. Check facing direction, floor height and the entire sequence at the delivery camera angle before encoding.

## 9. Production Guardrails for 3D Explainers (v1–v14 Lessons)

- **Analytical Distance Integration for Wheels/Tracks (Zero Phase-Change Snaps):** Never drive rotating wheels with `rotation = -t * speed * vel`; toggling `vel` across motion phases snaps angles back to `0` in 1 frame. Integrate cumulative travel monotonically (`dist(t)`), set `rotation = -dist(t) / R`, and pair halts/turns with subtle suspension pitch/roll and brake LEDs.
- **Toolpath Contact & Duty-Cycle Realism:** Anchor 3D-printed parts on a descending `bed_z` so the nozzle tip physically touches the top layer while tracing the perimeter. Drive industrial robot arms with a 3-stage duty cycle (*approach -> rock-steady hold + arc/sparks on a visible workpiece jig -> retract*) instead of continuous sine-wave wiping, and move soldering irons pin-to-pin across pads rather than bobbing on empty space.
- **Isolated Diorama + Elevated 3/4 Isometric Framing:** Never shoot architectural proofs (e.g., automatic mall doors) as a flat box straight-on from the front. Build an isolated exterior-to-interior diorama (plaza, canopy, signage, interior lobby depth, visitor trigger) and frame it from an **elevated 3/4 isometric angle** with capped emissives (`blowout > 242` `< 1.0%`) and clean hard cuts (no lingering bloom ghosting).
- **3D-vs-HUD Separation & Material Contrast:** Place 3D card miniatures over matte dark-slate backdrops (`#060b14`) using contrasting real-world materials (e.g., emerald PCB + gold traces, never cyan-on-cyan), avoid intersecting neon tubes across hero characters, and keep 3D subjects/props cleanly above bottom code/caption bars and clear of top headers.
- **All-Frame Coverage & Synced Scene A/B Gate:** Pair geometry contact checks (`1,770` frames) with a 100%-frame numerical/optical-flow/PTS scan (`0` blank, `0` frozen, `blowout < 1.5%`, `F0` vs `Flast` `MAD < 4.0` for loops) plus a synced-audio side-by-side `ab.mp4` of revised shots before delivery.
