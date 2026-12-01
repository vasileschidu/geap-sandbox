---
name: figma-to-code
description: Turn a Figma node into production UI that matches the design system exactly. Use whenever the user gives a Figma link / node id or asks to implement a design.
---

# Figma → code, accurately

1. **Session.** Parse fileKey + nodeId from the URL (`node-id=12-34` → `12:34`), open a Figma MCP session.
2. **Read.** `get_design_context` for the node, `get_screenshot` (maxDimension ≤ 1000) for the visual reference,
   `get_variable_defs` for the tokens the node uses.
3. **Map before coding.** Make a table: every visible element → inventory component in
   `components.md` (name + classes) or „NEW”. Show it if more than one element is NEW.
4. **Tokens.** Figma variables → `var(--…)` from `design-system.md`. A value with no token = ask, don't invent.
5. **Build.** Reuse the components verbatim; write layout only (grid / flex with token gaps).
   New components: full variant set + inventory row.
6. **Verify.** Render at 1440 and 375, screenshot, compare side by side with the Figma screenshot:
   spacing, type, colours, icon = label colour, hover on everything clickable, nothing clipped.
7. **QA.** Run the project's UI audit; fix major findings; re-run.
8. **Learn.** Anything you got wrong and the user corrected → add one line to `components.md`
   (the rule, where it applies) so it never happens again.
