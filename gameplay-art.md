# Gameplay color and shader reference

Treat the roles in [gameplay-colors.css](gameplay-colors.css) as a visual language, not a mandatory palette. Use shape, labels, or motion alongside color. Leave decorative colors and class/chord identities independent.

| Role | Use | Default direction |
| --- | --- | --- |
| `--game-vitals` / `--game-vitals-alt` | Player resources such as HP, mana, or time left | Rose for HP, cool blue for mana; use a calm local accent for a timer |
| `--game-danger` | Incoming damage, enemies, misses, and urgent warnings | Coral/pink; keep it distinct from an available control or a reward |
| `--game-objective` | Navigation markers, targets, and progress landmarks | Warm gold by default; lime is Queen's target color |
| `--game-interactive` | Action prompts, active controls, and input focus | Use each game's interaction accent; preserve text/icon contrast |

Auralis keeps lavender atmosphere and gold navigation. Crônicas da Arena uses the same roles in its inline palette to keep the r149 game self-contained, with blue-sky daylight and a gold portal. Câmera Distante preserves all six theme palettes and chord colors; input controls stay the same color when play/pause changes, and note feedback stays consistent across the highway and minimap. Queen Jogo uses teal for time and controls, lime for the target, and coral for time pressure.

For the fantasy games, follow [NPR Atelier's cel bands and view-angle rim](npr-atelier/scene.mjs): three diffuse-light bands, soft ambient fill, and a restrained cool edge against warm key light. Keep additive/path markers outside the toon ramp. Each game owns its Three.js material setup so Auralis can use r180 and Crônicas can keep r149.

Serve Auralis from the repository root so it can load the shared stylesheet. Câmera Distante and Queen Jogo keep local defaults so their documented standalone servers work without the stylesheet.
