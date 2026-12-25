# Lưu Thế Hà · Portfolio

[Portfolio](https://haluu07.github.io/) · [English](https://haluu07.github.io/?lang=en) · [GitHub profile](https://github.com/haluu07)

My portfolio is available in Vietnamese and English. Explore my work through the [four-part showreel](https://haluu07.github.io/#reel), [experience and education](https://haluu07.github.io/#experience), [skills](https://haluu07.github.io/#skills), [awards](https://haluu07.github.io/#awards) and an interactive [GitHub City](https://haluu07.github.io/#city).

## Explore

- Scroll to dive beneath the waves. One jellyfish rises out of the opening shot. Follow the manta ray past the coral, swim through the arch and watch for the humpback whale above the kelp. A current of luminous plankton marks the last cove. Stop to hold the camera or scroll up to retrace its path. The water, light and marine life continue to move gently until you pause effects. The depth scale represents reading progress. Select EXP, HachiTech or ICTU on the career timeline to jump to an entry.
- Select **Xem phim 3D** or **Play 3D film** for a 42-second tour of the same ocean with captions in your chosen language. Drag or scroll to scrub, or use the left and right arrow keys to step by one second. Press Space on the play button or timeline to pause or resume. Press Escape to return to your place. Sound is optional and fullscreen depends on browser support.
- Drag the jellyfish to turn it or tap to spin. Use the arrow buttons or focus the model and press ← or → to change its colour. On a phone, swipe vertically to scroll.
- View individual projects in the showcase, compare them in the desktop grid or switch to a list. Hover for a silent preview. Open a project for my contribution and repository links. In the showreel, select a chapter or let the videos play in sequence.
- Select a skill group or tap the model to change its shape. Drag the city to rotate it and select a building to inspect a date.
- Press `/` for HALUU OS and `Escape` to close a dialog. Type commands or tap shortcuts. Commands only control this page. Try `help`, `tea` or `dragon`.

Switch between day and night dives or change language in the header. The opening section has controls for optional underwater ambience, motion and intro replay. Click, scroll or press a key to skip the intro. Direct section links skip it automatically. The site respects reduced motion and keeps all sections readable when effects are paused.

## Build

With Python 3.10 or newer, run `python scripts/bundle.py` to create a single offline file at `_site/index.html`. It includes the fonts, artwork, project videos, code and a snapshot of GitHub activity. The [downloadable HTML](https://haluu07.github.io/Luu-The-Ha.html) is also available in the live site's footer. Use a browser that supports embedded H.264 video, such as Chrome. A download link appears if a clip cannot play inline.

The Pages workflow builds two editions. The web edition starts loading a content-hashed 3D engine alongside the page. Fonts, imagery and the engine can be cached independently. Project covers load near the gallery, video loads on demand and the underwater audio waits for a button press. The offline HTML embeds the same assets.

Where available, a Web Worker draws to an OffscreenCanvas. It keeps one frame in progress and the latest requested camera position. If the browser cannot run WebGL in a worker, the page builds the same scene in small batches on the main thread. The renderer adjusts resolution under sustained load, limits idle redraws and stops when the tab is hidden. The skills and city canvases allocate their full drawing buffers close to the viewport.

The water continues in front of the page. A transparent canvas shares the reef's projected sun, clock and scroll distance for nearby bubbles, particles and light shafts. Its drawing buffer is capped at 420,000 pixels. As you scroll, the headings, project illustrations and bubbles follow the same current. The illustrations drift farther than the text and tilt slightly. Both settle when you stop scrolling. The full project videos keep their original colors in the player.

Run the following from the repository root to preview both editions locally.

```sh
python scripts/bundle.py _site/Luu-The-Ha.html
python scripts/bundle.py --pages
python -m http.server 8080 --bind 127.0.0.1 --directory _site
```

Open [localhost](http://127.0.0.1:8080/). To preview unbundled sources during development, omit `--directory _site`.

## Activity

Run `python scripts/collect.py` to validate the [public calendar](https://github.com/users/haluu07/contributions). Run `python scripts/render.py` to regenerate the profile artwork. Pages builds on pushes, on manual dispatch and around 05:03, 13:03 and 18:03 Vietnam time. If the calendar is unavailable, the build uses its dated fallback.

Each day is a building. Height scales with the square root of that day's count. One contribution equals one XP. Each 100 XP within the displayed date range adds one level. The best streak counts consecutive active days in that range.

## Credits

Both portraits use my GitHub photo (`media/ha.jpg`). The underwater background (`media/reef.webp`, served as `media/reef-light.webp`) and the project illustrations (`media/covers.webp`) were generated with OpenAI ImageGen. The water ambience (`media/dive.mp3`) was generated with OpenAI Sound and edited for level and fades.

The original dive scene uses custom geometry and shaders with [Three.js](https://threejs.org/) r180. A minified build is included under the [MIT license](vendor/three-LICENSE.txt). The water uses four Gerstner waves, a procedurally generated texture for finer ripples, light shafts and caustics on the seabed. The camera, reef, jellyfish, manta, whale, fish, plankton and kelp are rendered with WebGL 2. The renderer limits terrain and fish geometry to the visible stretch of the dive. A small still (`media/first.webp`) covers the opening while the scene loads. If WebGL is unavailable, the controls cycle through three stills rendered from the same model (`media/forms.webp`). The intro, skills and GitHub City use the Canvas API. [Aron Pereira’s experience page](https://www.aronpereira.com/#experience) inspired the scroll interaction and career timeline.

- [AI Office 3D](https://github.com/haluu07/Van_Phong_AI/tree/8c6dddd220f85d473f48f01c3784b9de959aa383) shows the local office tour and room controls with the agent server offline.
- [Proteus OS](https://github.com/CuongKenn/ICTU-Proteus-OS/tree/6afbbaddec44aba36e8d78efb77dc78fd40942c8/landing-page) shows the project team’s landing page.
- [OpenAgri](https://github.com/CuongKenn/ICTU-OpenAgri) is represented by an original chart animation based on the project's sample soil dataset in `backend/data/vietnam_32_provinces_soil_ngsi_ld.json`. The Android app is available from the team’s releases.
- [VideoTeaching](https://github.com/Cong-ty-TNNH-Q-Tech/CreateVideo-Website/blob/65adba224f5716190bc0cde2560538eb2964505b/templates/presentation.html) shows the local editor with three sample slides. No audio synthesis was run.

Font licenses for Be Vietnam Pro, DM Sans, Instrument Serif, Manrope and Space Mono are in `fonts/`.
