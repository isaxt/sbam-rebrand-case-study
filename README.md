# SBAM rebrand case study

A self-started concept. SBAM didn't commission it.

Open `index.html` in a browser. There is nothing to install or build.

## Pages

- `index.html` is the case study.
- `website.html` is the concept home page for SBAM. A bar at the top says it isn't SBAM's real site.

## Files

- `css/base.css` holds the colors, type and anything both pages share. `case-study.css` and `website.css` hold the rest.
- `js/settle.js` draws the pixel animation. `js/case-study.js` runs the three-logo slider and the scrolling sneaker story.
- `js/cells/` holds the picture data for the animation, one file per picture.

## Using the settle animation

Load a picture file and `settle.js`, then add a canvas:

```html
<canvas data-settle="sneaker-dark" data-to="0.46" data-play="load"></canvas>
```

- `data-to` is how settled the picture ends up. `-0.35` is loose noise and `1.05` is solid.
- `data-play="load"` plays once. Leave it out and the picture follows the scroll.
- Give the canvas a width and an `aspect-ratio` in CSS that match the picture's grid.

People who ask their device for less motion see the finished picture straight away.

## Before you put it online

- Add the photographers' names to the credits in `index.html`, and check each photo's license.
- SBAM's logo, name and website screenshot belong to SBAM.

The fonts, Source Serif 4 and Hanken Grotesk, are free to use under the SIL Open Font License.
