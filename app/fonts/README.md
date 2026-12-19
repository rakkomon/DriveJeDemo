# Plus Jakarta Sans local asset

`PlusJakartaSans-variable.ttf` is the unmodified normal variable font extracted from the repository's existing `brand-assets/plus-jakarta-sans.zip` (`PlusJakartaSans[wght].ttf`). Its `fvar` weight axis is 200–800.

SHA-256: `89b3fb38aa0d275d7a731d0d817a4f1622b316b4d7fbdedcf02ee9099ff68bc8`.

The root layout uses Next's supported `next/font/local` loader and preserves `--font-plus-jakarta-sans` and `display: swap`. This removes the Google-font query resolution path that failed during portal HTTP test startup. Inter and Manrope remain unchanged. No authentication routes, HTTP expectations or timeouts were changed.

Redistributed under the SIL Open Font License in `PlusJakartaSans-OFL.txt`, sourced from https://raw.githubusercontent.com/google/fonts/main/ofl/plusjakartasans/OFL.txt on 23 November 2026. Upstream project: https://github.com/tokotype/PlusJakartaSans.
