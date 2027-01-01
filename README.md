# Softserve™

[Live demo](https://m1rariel.github.io/softserve-type/)

An experimental type foundry concept and an interactive specimen of **Fraunces** by Undercase Type. The page runs entirely in the browser. It serves the original variable font, its license and the other interface fonts locally.

![Softserve homepage with a glossy acid-green Fraunces ampersand](docs/preview.jpg)

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm install
npm run dev
```

`npm run build` checks strict TypeScript with vue-tsc and builds the static site into `dist/`. Run `npm run preview` to inspect the production build. Vite uses a relative base (`./`) so the site can be hosted under a project subdirectory.

## Explore

- Scroll to change the six sculptures. Move the pointer or drag across a letter to tilt it. Swipe horizontally on touch screens, press the arrows or choose a character directly.
- Open the index to jump to a chapter. The type tester accepts multiline text and exposes size, weight, softness, optical size and the binary Wonk axis. Reset restores the original specimen.
- Select a glyph to inspect its Unicode code point. The grid is a selection from the typeface.
- Download the variable TTF and its OFL license together as a ZIP. No account or server-side processing is involved.

## Rendering

Vue 3 manages navigation and specimen controls. Three.js loads on demand when WebGL 2 is available. In `src/inflate.ts`, the browser rasterizes the selected glyph and solves a pressure field within its silhouette. Two triangulated shells meet around the outer edge and the counters. A smoothing pass rounds the contours. The shader in `src/scene.ts` simulates studio lights reflecting off the resulting mesh.

Rendering stops when the canvas leaves the viewport. Reduced motion disables drift, pointer tilt and animated swaps. Without WebGL the parade uses styled text and keeps the same controls.

## Assets

The mark, geometry and shaders were made for this project. The three source fonts come from the Google Fonts repository under the SIL Open Font License 1.1. The tester and ZIP use the original variable Fraunces file.

For consistent canvas outlines across browsers, the 3D scene uses [Softserve Parade Black](public/fonts/SoftserveParade-Black.ttf), a static six-glyph subset of Fraunces (`&aSg8?`). It was instantiated with fontTools at `wght=900 SOFT=100 opsz=48 WONK=1`, renamed and distributed under the [same OFL](public/fonts/fraunces-OFL.txt).

| Font | Use | Source | License |
| --- | --- | --- | --- |
| Fraunces | Sculptures, tester, specimen, download | [Undercase Type](https://github.com/google/fonts/tree/main/ofl/fraunces) | [OFL](public/fonts/fraunces-OFL.txt) |
| Manrope | Display and interface text | [Manrope project](https://github.com/google/fonts/tree/main/ofl/manrope) | [OFL](public/fonts/manrope-OFL.txt) |
| DM Mono | Labels and coordinates | [DM Mono project](https://github.com/google/fonts/tree/main/ofl/dmmono) | [OFL](public/fonts/dmmono-OFL.txt) |
