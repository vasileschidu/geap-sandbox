---
name: components
description: Component inventory — exact classes, markup and states of every UI component. Check before writing any markup.
---

# Components

## 1. How the class system works
<!-- Base class = component, `--modifier` = look, `__part` = child, `is-*` / `has-*` = state.
     Describe your real conventions here (React props, Angular inputs, CSS modules…). -->

## 2. Component Inventory
| Component | Real classes / import | Variants & sizes | States covered | Where used |
|---|---|---|---|---|
| Button | `btn btn-primary|btn-neutral|btn-text-* btn-sm|btn-md|btn-lg` | Small 32 · Medium 40 · Large 48, icon 16/20 | hover · active · focus-visible · disabled · loading | everywhere |
| Input | `…` | desktop 40 · phone 48 (16/24 text) | hover · focus · error · disabled · read-only | forms |
| <!-- one row per component; fill from your code, not from Figma --> | | | | |

## 3. Component contracts
<!-- Per component: the exact markup, sizes in tokens, each state, do / don't. -->

## 4. Product rules
<!-- Decisions the PO/team made once ("last row has no divider", "destructive = red"…).
     Add one line every time a correction is made. -->

## 5. Building new components
1. Search this file and the code first — most "new" components already exist under another name.
2. Base class = component name; `--modifier` for look; `__part` for children; `is-*` / `has-*` for state.
3. Tokens only — never hex or px.
4. Full variant set: default · hover · active · focus-visible · disabled · error · success.
5. JS behaviour gets a `data-*` contract, documented here.
6. Record every new component here (inventory row + contract) in the same change.
