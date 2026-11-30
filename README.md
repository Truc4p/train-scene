# The Golden Line

A small, procedural Three.js train ride from a bright morning departure to a
starry night arrival, traveling from the countryside into a tropical cove. The
sky, lighting, landscape colors, clock and station readouts change along the
route. The locomotive, three passenger carriages, track, trees, grass, palms,
beach, ocean, hills and smoke are generated in JavaScript; no 3D assets are
required.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`.

## Controls

- Drag on the scene to look around.
- Press **C** or use the camera button to cycle through side, front, cab and passenger-car interior views.
- Press **Space** or use the pause button to pause or resume.
- Adjust the speed with the slider.
- Press **M** or use the sound button to toggle the synthesized train sound.

The scene is assembled in `src/main.js`; the overlay and responsive layout are in
`index.html` and `src/style.css`.
