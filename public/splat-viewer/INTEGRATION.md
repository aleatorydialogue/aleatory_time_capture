# Living room viewer

The homepage loads this directory in a same-origin iframe after a visitor chooses **Explore in 3D**. The opening orbit faces the balloon toss. **Reset view** restores this camera. The separate homepage film and capture tour are independent.

## Media and verification

Run `bash scripts/stage-balloon.sh` at the repository root before preview or build. The [versioned release](https://github.com/aleatorydialogue/aleatory_time_capture/releases/tag/balloon-living-room-v1) supplies only the approved derivatives. The build verifies the SHA-256 digests before staging them at `public/splat-viewer/balloon-v1/`. Do not commit the payloads.

| Asset | Bytes | Purpose |
| --- | ---: | --- |
| flight.fsp.gz | 13,441,236 | Six seconds of motion |
| room.ply | 22,063,053 | Static room |
| preview.jpg | 193,746 | Still before interaction |
| balloon-toss.mp4 | 2,745,274 | Silent video fallback |

The manifest pairs the two models and their registration. The opening camera and floor entry share a leveled frame with approximate scale. Keep the pair, byte counts and settings together. New content requires its own review and versioned release. Update the staging script, manifest, cache keys and homepage links together.

Use `npm run check` and `npm run build`, then serve the result over HTTP. Verify desktop and narrow layouts, the direct video link, no model transfers before activation, room visibility, motion, pause, scrub, orbit, reset and fullscreen. Recheck on the live origin after deployment. Physical AR scale and performance require device testing.

The bundled viewer remains at revision `9d0f45a` with this site's HTML wrapper. Preserve the wrapper, license and third-party notices when updating. The default uses GPU spline animation with sorted rendering. The standalone URL accepts `?webgl` for compatibility or `?cpu` for comparison.

## Recovery

Revert the homepage replacement commit on the current main branch and let Pages rebuild. The previous working site revision was `53be4e3`. Its playroom media and viewer bundle remain available. Reverting the site alone does not remove a public release.
