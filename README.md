# The Winter House

A candlelit holiday dining room built entirely from procedural Three.js
geometry: a dressed fireplace, evergreen wreath and garlands, place settings,
chairs, chandelier, and a black-and-ivory checkerboard floor. No 3D assets are
required.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`.

## Controls

- Drag on the scene to look around.
- Use **Change view** or **Wander through the room** to cycle through five camera views.

The holiday scene is assembled in `src/holiday.js`; its overlay and responsive
layout are in `index.html` and `src/holiday.css`. The original train ride remains
available at `/train.html`.
