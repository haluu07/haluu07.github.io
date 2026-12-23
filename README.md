# Lưu Thế Hà · Portfolio

[Portfolio](https://haluu07.github.io/) · [English](https://haluu07.github.io/?lang=en) · [GitHub profile](https://github.com/haluu07)

My portfolio is available in Vietnamese and English. Explore my work through the [four-part showreel](https://haluu07.github.io/#reel), [experience and education](https://haluu07.github.io/#experience), [skills](https://haluu07.github.io/#skills), [awards](https://haluu07.github.io/#awards) and an interactive [GitHub City](https://haluu07.github.io/#city).

## Explore

- Drag the blue sculpture to rotate it or tap it to spin. Try the other two forms with the arrows or focus the model and press ← or →. On a phone, drag horizontally to rotate and swipe vertically to scroll.
- Switch between the project grid and list. Hover over a project for a silent preview. In the showreel, select a chapter or let the videos play in order. Open a project for my contribution and the repository links.
- Select a skill group or tap the model to change its shape. Drag the city to rotate it and select a building to inspect a date.
- Press `/` for HALUU OS and `Escape` to close a dialog. Type commands or tap the shortcuts. Commands only control this page. Try `help`, `tea` or `dragon`.

Audio is opt-in and synthesized in the browser. Change theme and language in the header. Sound, motion and intro replay controls are at the bottom of the opening section. As you scroll, headings rise word by word, project covers open and the city builds up. Scroll back to reverse the reveals. The site respects reduced motion. Click, scroll or press a key to skip the intro and use **Replay intro** to see it again. Direct section links skip the animation. The dial follows the intro timeline while the portrait and fonts load.

## Build

With Python 3.10 or newer, run `python scripts/bundle.py` to create a single offline file at `_site/index.html`. It includes the fonts, artwork, project videos, code and a snapshot of GitHub activity. The [downloadable HTML](https://haluu07.github.io/Luu-The-Ha.html) is also available in the live site's footer. Use a browser that supports embedded H.264 video, such as Chrome. A download link appears if a clip cannot play inline.

The Pages workflow builds two editions. The web edition requests MP4 files on demand so playback can use the browser's native streaming support. Run the following from the repository root to preview both editions locally.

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

Both portraits use my original GitHub photo (`media/ha.jpg`). The project covers in `media/covers.webp` are illustrations generated with OpenAI ImageGen. The intro, skill models, city and closing ribbon use the Canvas API. The interactive sculpture uses native WebGL 2. If the browser cannot create a context or loses it, the arrows cycle through three stills rendered from the same geometry (`media/forms.webp`).

- [AI Office 3D](https://github.com/haluu07/Van_Phong_AI/tree/8c6dddd220f85d473f48f01c3784b9de959aa383) shows the local office tour and room controls with the agent server offline.
- [Proteus OS](https://github.com/CuongKenn/ICTU-Proteus-OS/tree/6afbbaddec44aba36e8d78efb77dc78fd40942c8/landing-page) shows the project team’s landing page.
- [OpenAgri](https://github.com/CuongKenn/ICTU-OpenAgri) is represented by an original chart animation based on the project's sample soil dataset in `backend/data/vietnam_32_provinces_soil_ngsi_ld.json`. The Android app is available from the team’s releases.
- [VideoTeaching](https://github.com/Cong-ty-TNNH-Q-Tech/CreateVideo-Website/blob/65adba224f5716190bc0cde2560538eb2964505b/templates/presentation.html) shows the local editor with three sample slides. No audio synthesis was run.

Font licenses for Be Vietnam Pro, DM Sans, Instrument Serif, Manrope and Space Mono are in `fonts/`.
