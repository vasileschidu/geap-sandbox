# Project instructions for Claude

## Source of truth (in this order)
1. `.claude/skills/components/components.md` — exact classes / markup / states of components that already exist.
2. `.claude/skills/design-system.md` — token values (colour, spacing, radius, shadow, type).
3. Figma (MCP `get_design_context` / screenshot) — layout and composition ONLY.
   Once a component exists in (1), Figma is never the source of its markup, padding or states again.

Where shipped code and these docs disagree, the code is ground truth — fix the doc.

## Before writing ANY markup or CSS
1. Look up the Component Inventory in `components.md`.
2. If it exists, copy it exactly. Do NOT invent class names, adjust padding "to fit",
   change hover / focus / active / error colours or restructure the DOM.
3. Only if nothing matches, build new — follow "Building new components" in `components.md`
   (full variant set: default / hover / active / focus-visible / disabled / error / success)
   and add an inventory row in the same change.
4. Never hardcode hex or px. Only `var(--…)` tokens from `design-system.md`.

## Working from Figma (MCP)
1. Pull the node with `get_design_context` (+ `get_screenshot` to compare).
2. Map EVERY element of the result to the Component Inventory — before writing code.
3. For anything in the inventory, ignore the generated code and reuse the real component.
4. Only elements genuinely absent from the inventory get new code.
5. Treat generated code as a reference: never paste its absolute positions, px values or hex colours.

## When in doubt
Ask before inventing a value. Never guess a hover colour or a padding.

## Definition of done
Render the changed screen at desktop + phone width, compare with the Figma screenshot,
run the UI QA (tokens, spacing scale, hover on every interactive element, components only),
fix the major findings, then report.
