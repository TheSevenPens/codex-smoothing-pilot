# Smoothing lab

Independent implementation of [devnotes #142](https://github.com/TheSevenPens/devnotes/issues/142).
Draw with a pressure-sensitive pen, or replay one of 60 bundled contact strokes from Stroke
Corpus. Compare filtering with a visible pulled string, and tune position and pressure
independently for two round brushes. The shell is an unchanged copy from the guide.

```
npm ci
npm run serve
# http://localhost:3000/
```

This is a plain static page: no build or backend is required. On GitHub Pages, publish the
repository root. All asset URLs are relative, including modules, recordings and the shell
specification. `.github/workflows/pages.yml` deploys the small static artifact after a merge
to main, or a manual workflow dispatch; select **GitHub Actions** as the Pages source.
A local repository-subpath check is automated; it is not proof of a live deployment.
Pages is currently disabled; enabling it through this connection returned HTTP 403. An
owner can publish the review branch via Settings → Pages → Deploy from a branch →
`codex/issue-142-independent` → root, then switch to GitHub Actions after merging.

The Sketch round and Careful round brush buttons each restore their own settings. B/E
select the sketch brush/eraser tool. The Careful round brush button paints normally; E
uses its settings to erase. Delete clears the canvas; Ctrl+Z and Ctrl+Shift+Z undo/redo.
Replay overlays the dashed recorded route on the solid output and plays at host-arrival
timing. It adds one history step per stroke and can be stopped. To compare the same stroke,
keep the selection, change settings, and replay again (clear between comparisons if helpful).

Filtering strength maps linearly to a 0–150 ms time constant; pulled string strength maps
to a 0–50 px radius. Pressure always uses its own filter. At 0 the corresponding values
pass through exactly. Input coordinates retain subpixels at a fixed 100% view. Replay
only translates the paths; large traces can clip. Speed is an arrival-based segment
estimate, including batching; the lag readout is algorithmic separation in document pixels,
not hardware input-to-photon latency. Lift/cancel extends to the last received contact,
ignoring release coordinates. Settings cannot change during an active stroke/replay.

```
npm test             # SF1–SF8, each injected fault, and all 60 corpus strokes
npm run test:ui      # browser interaction, pressure raster, replay, root/subpath
npm run test:shell   # original C1–C13 in light/dark at device scales 1/1.5/2
```

Browser runners use `/usr/bin/chromium`; set `CHROMIUM_PATH` for another installation.
CI installs Playwright's matching Chromium. JSON evidence is in `results/`; UI and shell
screenshots are generated locally. See [TEACHING.md](TEACHING.md) for the explanation,
[REPORT.md](REPORT.md) for decisions, evidence and gaps, and [MANUAL.md](MANUAL.md) for the
physical pen acceptance worksheet. [Shell provenance](shell/ORIGIN.md) and
[recording attribution](data/ORIGIN.md) identify the source revisions and license.

No physical pen or tablet was available for this implementation's automated checks.
