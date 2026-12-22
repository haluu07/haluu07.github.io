# Lưu Thế Hà · Portfolio

[Portfolio](https://haluu07.github.io/) · [English](https://haluu07.github.io/?lang=en) · [GitHub profile](https://github.com/haluu07)

The bilingual portfolio includes an interactive orbital scene around my [GitHub portrait](https://github.com/haluu07), project videos, experience, education, skills, awards and an explorable GitHub city. Use the header to select a theme or pause motion. Press `/` for HALUU OS and `Escape` to close a dialog. Terminal commands only control this page.

## Motion

Click, scroll or press a key to skip the opening animation. Select **Replay intro** at the foot of the first screen to play it again. Links to specific projects or sections open directly. The dial tracks the opening sequence and waits for the portrait, background and fonts before finishing. It does not measure network bytes.

Click the portrait for a burst of starlight. Hover over a project to preview the video without sound. Tap the 3D sculpture or hover over a skill group to change its shape. The city rises into view the first time it reaches the screen. The page respects reduced motion and remembers the pause setting.

## Build a standalone file

With Python 3.10 or newer, run `python scripts/bundle.py`. Open `_site/index.html` directly. The build embeds fonts, portrait, video files, code and activity data into one HTML file. Only external links need an internet connection.

The bundle places the four video payloads after the interface scripts. A project opened while its clip is still downloading displays a poster until the player can use that clip.

For development, run `python -m http.server 8080 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8080/).

## Activity

Run `python scripts/collect.py` to validate the [public calendar](https://github.com/users/haluu07/contributions). Run `python scripts/render.py` to regenerate the profile artwork. Pages builds on pushes, on manual dispatch and around 05:03, 13:03 and 18:03 Vietnam time. If the calendar is unavailable, the build uses its dated fallback.

Each day is a building. Height scales with the square root of that day's count. One contribution equals one XP. Each 100 XP within the displayed date range adds one level. The best streak counts consecutive active days in that range.

## Credits

The space backdrop in `media/horizon.webp` was generated with OpenAI ImageGen. The logo, orbital scene and interactive models use the browser's Canvas API.

- [AI Office 3D](https://github.com/haluu07/Van_Phong_AI/tree/8c6dddd220f85d473f48f01c3784b9de959aa383) shows the local office tour and room controls with the agent server offline.
- [Proteus OS](https://github.com/CuongKenn/ICTU-Proteus-OS/tree/6afbbaddec44aba36e8d78efb77dc78fd40942c8/landing-page) shows the project team’s landing page.
- [OpenAgri](https://github.com/CuongKenn/ICTU-OpenAgri) is represented by an original chart animation based on the project's sample soil dataset in `backend/data/vietnam_32_provinces_soil_ngsi_ld.json`. The Android app is available from the team’s releases.
- [VideoTeaching](https://github.com/Cong-ty-TNNH-Q-Tech/CreateVideo-Website/blob/65adba224f5716190bc0cde2560538eb2964505b/templates/presentation.html) shows the local editor with three sample slides. No audio synthesis was run.

Font licenses for Be Vietnam Pro, Manrope and Space Mono are in `fonts/`.
