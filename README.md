# HALUU OS

[Visit Lưu Thế Hà’s desktop](https://haluu07.github.io/) · [GitHub profile](https://github.com/haluu07)

A bilingual portfolio with a pixel companion, a browser-only terminal and a 3D visualization of the public GitHub calendar. Press `/` to open the terminal and `Escape` to close a window. The scene follows Vietnam time. Use the toolbar to change the scene, pause effects or enable UI sounds. The default language is Vietnamese. [Open in English](https://haluu07.github.io/?lang=en).

## Local preview

Run `python -m http.server 8080 --bind 127.0.0.1` from this directory and open [localhost](http://127.0.0.1:8080/). The checked-in assets work without network requests to GitHub.

## Profile assets

Run `python scripts/collect.py` to validate and cache the [public calendar](https://github.com/users/haluu07/contributions). Run `python scripts/render.py` to regenerate the profile artwork. The optional argument is `day`, `dusk` or `night`. Python 3.10+ is sufficient. Pages runs the same steps on pushes, on manual dispatch, and around 05:03, 13:03 and 18:03 Vietnam time. A failed calendar check retains the dated fallback. Generated updates stay in the Pages artifact and do not create profile commits.

One public contribution equals one XP. The level starts at one and increases every 100 XP within the displayed date range. This is a visual convention. The best streak counts consecutive active days in that range.

## Media and credits

- [AI Office 3D](https://github.com/haluu07/Van_Phong_AI/tree/8c6dddd220f85d473f48f01c3784b9de959aa383) shows the local office tour and room controls with the agent server offline.
- [Proteus OS](https://github.com/CuongKenn/ICTU-Proteus-OS/tree/6afbbaddec44aba36e8d78efb77dc78fd40942c8/landing-page) shows the project team’s landing page.
- [OpenAgri](https://github.com/CuongKenn/ICTU-OpenAgri) is represented by an original chart animation based on the project's sample soil dataset in `backend/data/vietnam_32_provinces_soil_ngsi_ld.json`. The Android app is available from the team’s releases.
- [VideoTeaching](https://github.com/Cong-ty-TNNH-Q-Tech/CreateVideo-Website/blob/65adba224f5716190bc0cde2560538eb2964505b/templates/presentation.html) shows the local editor with three sample slides. No audio synthesis was run.

Original desktop landscapes created with OpenAI image generation. Pixel characters and icons from the HALUU07 profile and desktop. Font licenses for Be Vietnam Pro, Manrope and Space Mono are in `fonts/`.
