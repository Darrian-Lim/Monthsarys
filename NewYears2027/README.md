# A Year Begins With You — 2026 → 2027

A New Year's film for Karis, in six chapters and an end-credits epilogue. It's a static site that works on GitHub Pages, in a subfolder, or opened straight from `index.html`.

| | Chapter | What happens |
|---|---|---|
| 01 | **The Invitation** | A gold-foil ticket to a private screening. Press and hold the wax seal to tear the stub, then the opening titles roll. |
| 02 | **The Year That Was** | Photographs hang on a gold thread through 2026. Pick one up, then turn it over to read the note on the back. |
| 03 | **Our Little Universe** | Seven dormant stars that glow as you get near. Waking one reveals a message and draws the lines between stars. At the end they spell a **K**. |
| 04 | **Before the Clock Turns** | A ten-second scripted countdown from 23:59:50 on a gold clock. It works whenever it's opened. |
| 05 | **00:00** | Flash to midnight. Firework sparks gather into **2027**, then the message appears. Tap the sky to light your own. |
| 06 | **For Every Year After** | A letter folded in three. Tap to unfold it, and the signature writes itself. |
| ∞ | **Credits** | A short end-credits roll, then *Relive midnight*, *Watch again from the start* or *Read the letter again*. |

## Personalising it

**Everything personal is in `js/content.js`.** You shouldn't need to touch any other file.

- Any text starting with `TODO:` is a placeholder. On the page it gets a dashed gold outline and a ✎ tag, and the **Draft** ribbon (bottom-left, or top-left on phones) counts what's left. Rewrite the text and delete `TODO:`. Once there are no placeholders and every photo slot is filled, the ribbon disappears.
- To preview without the dashed outlines, set `showPlaceholderMarks: false`.
- Open the browser console to see a list of every remaining placeholder.

### Photos
The photos are in `assets/photos/memory-01…09.jpg`: moments from across the year, oldest first, each labelled with the day it was taken. To swap one, replace the file or change `photo` in `js/content.js`. Landscape photos become landscape prints automatically, and `position: "50% 20%"` picks the crop.

### Music (optional)
By default, a soft score is generated in the browser, and only after Karis turns the sound on. Nothing ever autoplays. To use a song instead, put an `.mp3` you're allowed to use in `assets/audio/` and set `music.src`.

### Previewing one chapter while editing
Add `?scene=` to the address: `index.html?scene=3` opens chapter 03, and `?scene=credits` opens the ending. Without it, the film starts from the ticket.

## Files
```
index.html            the stage (structure only)
css/film.css          all styling
js/content.js         ← your words, photos, music
js/app.js             the director: chapters, transitions, interactions
js/sky.js             the starfield behind everything
js/constellation.js   chapter 03
js/fireworks.js       chapter 05
js/audio.js           generated score + sound effects
assets/fonts/         self-hosted fonts (Bodoni Moda, Newsreader, Archivo, Caveat, Pinyon Script)
assets/photos/        your photographs
assets/audio/         optional song
```

## Notes
- **Accessibility:** if "reduce motion" is turned on, the fireworks, sway, parallax and fold animations are replaced by gentle fades. Every interaction works with a keyboard, and the stars, photos and letter are real buttons. Screen-reader users can open the ticket with a single activation.
- **Performance:** the fireworks cap their particle count (lower on phones), and canvases stop drawing when their chapter isn't on screen.
- **Fonts:** all under the [SIL Open Font License 1.1](https://openfontlicense.org).
- Tested with Chrome at desktop, laptop, tablet and phone sizes, over http and opened as a file, with and without reduced motion: no console errors.
