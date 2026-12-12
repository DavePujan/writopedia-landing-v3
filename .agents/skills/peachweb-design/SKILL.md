---
name: peachweb-design
description: >-
  Peachweb 3D-product-builder marketing design system (colors, typography, radii,
  spacing, components, and layout guidance). Use this skill when designing or
  building landing pages, marketing surfaces, or 3D creative-tech UIs that match
  the Peachweb aesthetic.
---

# Peachweb Design System

Use this skill when building or styling web interfaces inspired by the Peachweb
3D-product-builder marketing aesthetic: an airy white canvas paired with floating
3D/CGI hero imagery, deep-indigo ink (`#20174e`), electric-cyan (`#00f0ff`) and
violet (`#5328ff`) accents, tight-set `Inter`/`Outfit` display typography,
pill-shaped navigation and CTAs, and large rounded lavender cards (`#f6f5ff`).

## Reference Specification

Read the full design token specification and component/layout breakdown before
implementing UI components or CSS/Tailwind themes:

- [DESIGN.md](./references/DESIGN.md)

## Usage Workflow

1. Read [DESIGN.md](./references/DESIGN.md) to extract the exact color tokens,
   type scale, border radii, spacing rhythm, and component specs.
2. Map the tokens (`colors`, `typography`, `rounded`, `spacing`, `components`)
   into your project's CSS variables or Tailwind theme.
3. Combine with 3D/WebGL/GSAP skills in `.agents/skills/` when implementing
   floating 3D hero visuals and scroll-linked motion while keeping the UI chrome
   minimal and high-contrast.
