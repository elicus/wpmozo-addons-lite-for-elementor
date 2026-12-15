# Anime.js subset build

`anime.min.js` is a subset of [Anime.js](https://animejs.com) v5.0.1 (MIT, see `LICENSE.md`),
built once and committed. The plugin has no build system, so nothing here runs on install.
It replaces GSAP and ScrollTrigger, which are not GPL-compatible. Scroll handling is in
`assets/js/wpmozo-scroll/`, which is the plugin's own code.

It exposes one global, `anime`, with: `animate`, `createTimeline`, `createAnimatable`,
`createScope` and `utils`. Add an export below only when a widget needs it.

## Rebuild

Run in an empty folder outside the plugin:

```bash
npm init -y
npm install --ignore-scripts animejs@5.0.1 esbuild@0.24.2
```

Create `entry.js`:

```js
export { animate } from 'animejs/animation';
export { createTimeline } from 'animejs/timeline';
export { createAnimatable } from 'animejs/animatable';
export { createScope } from 'animejs/scope';
export { utils } from 'animejs';
```

Build, then copy `out/anime.min.js` here and `node_modules/animejs/LICENSE.md` next to it:

```bash
npx esbuild entry.js --bundle --minify --format=iife --global-name=anime --target=es2018 --legal-comments=none --banner:js="/*! Anime.js v5.0.1 (subset: animate, createTimeline, createAnimatable, createScope, utils) | MIT License | (c) Julian Garnier | https://animejs.com */" --outfile=out/anime.min.js
```

Size of the v5.0.1 build: 55 KB raw, 22 KB gzip.
