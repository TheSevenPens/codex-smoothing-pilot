# Independent pilot report

## Scope and provenance

Built only in `TheSevenPens/codex-smoothing-pilot`, in the separate checkout
`/workspace/smoothing-independent`, branch `codex/issue-142-independent`, starting from
`8fcedcd4e58120a32dd2be6b849a69df191d39f0`. The original uncommitted checkout was preserved.
The guide's files were read through `git show`; nothing was written to that repository.
Guide revision: `de6cbdcf5f875b9e1fd7f788d95e86a08276bc2b`.

At intake, before the user chose an independent build, I read the existing checkout's
`REPORT.md` and package metadata. That was exposure to prior work and limits the independence
of the gap evaluation. After the user requested an independent version, I consulted none
of its source, tests or teaching notes, and reused none of its files. This implementation
and its tests were written in the fresh checkout. No issue #143 or reference app code was
read. The required shell and its conformance runner were read/copied as the issue directs.

Reading order: the pilot chapter; the shell README; the shell contract; the linked Position
Smoothing and Pressure and smoothing pages; Stroke Corpus FORMAT.md. Shell source was
consulted only to integrate the contract and its control descriptors. Corpus recordings
are data, not implementation examples. `shell/ORIGIN.md` and `data/ORIGIN.md` pin sources.

## Decisions the text leaves to the builder

- Filtering is a first-order low-pass with time constant `1.5 × strength` milliseconds.
  Zero bypasses exactly. The response assumes linear motion between timestamps and
  integrates that interval exactly. Equal/backwards timestamps advance no filter time;
  no synthetic time is added. No speed-dependent tuning is hidden from the artist.
- Pulled string radius is `strength / 2` document pixels. If distance from brush to pen
  exceeds the radius, move the brush along that vector by the excess. Inside the circle,
  emit no ink. The first string sample is not a dab at nonzero strength. The tether/circle
  is an overlay; it is not baked into the picture.
- Pressure uses its own first-order response. Width is proportional to pressure, with
  a 0.25 px minimum diameter for positive pressure; zero draws nothing. No pressure curve,
  prediction or post-stroke curve fitting was added.
- Lift, cancellation and capture loss commit at the last *received contact*, keeping
  filtered pressure through the straight catch-up. Release coordinates are ignored.
  Dropping a contact cannot reveal where the pen actually lifted; SF7 does not claim it can.
- Settings are stored per brush in localStorage. They cannot change during a stroke or
  replay. Two brush buttons paint; E uses the Careful round settings to erase. B restores
  the sketch brush. Replay always paints for comparisons.
- Replay uses host `arrived` microseconds, converted to milliseconds. Corpus FORMAT.md
  warns that this Cintiq/Wintab `at` is a packet counter, unsuitable for ordinary speed.
  Arrival batching is preserved; a zero-time segment reports speed 0, not infinity.
  This is an arrival-based estimate, not instantaneous physical nib speed. Coordinates
  retain native distances and are translated below the replay controls. Nothing is scaled
  to fit; large recordings can clip. Raw dashed paths are drawn over ink so both remain visible.
- The fixed 100% canvas makes reported document-pixel separation interpretable. Commands
  outside the pilot are disabled. The app does not implement painting-document features.

## Part 1: implementation and evidence

`npm test`: SF1–SF8 pass; every named fault throws an assertion. The fault switches change
production functions used by the app; there is no separate substitute test implementation.
`results/smoothing.json` contains fault messages and numerical results.

| Check | Fixture and acceptance | Fault caught |
| --- | --- | --- |
| SF1 | Exact zero-strength identity, both methods | Nonzero response at setting 0 |
| SF2 | 40 px/s line, 3 px 7 Hz wobble, 200 Hz, ignore first second; RMS strictly decreases at 0/30/80 and ends below 0.6 px | Filtering does nothing |
| SF3 | Pixel-gap table at 40/200/800 px/s and strengths 10/40/80; strictly increasing in both dimensions | A time quantity reported as lag |
| SF4 | Linear motion at 100/200 Hz agrees within 1e-8 px; uneven/repeated timestamps match analytical response | Per-report coefficient silently changes strength |
| SF5 | Pressure fluctuation falls by over half; positions remain exactly raw | Pressure control also filters position |
| SF6 | Two distinct position/pressure pairs survive switching | One global pair |
| SF7 | Drop final recorded contact, finish exactly at last received contact, both methods | No catch-up leaves endpoint short |
| SF8 | Fast right-angle peak, 600 px/s on each leg, default sketch strength 6; path approaches peak within 6 px | Excessive 600 ms default filtering |

These synthetic fixtures define controllable motion and known faults; their thresholds
are engineering decisions, not measured human perceptual thresholds. SF4 equivalence is
for the same reconstructed linear motion, not different noisy paths merely sampled at
different rates. Its deliberately tight numerical tolerance is not a claim of subpixel
hardware accuracy. SF8 applies to the sketch/filter default, not the stronger second brush.

In addition, all 60 real contact strokes in the three unmodified Corpus recordings pass
zero-strength identity, finite-value, endpoint and string-radius checks at strengths
0/30/100, both methods. These complement, rather than replace, the canonical SF fixtures.

Actual results: SF2 RMS 2.119 → 0.953 → 0.394 px. SF8 closest approach 4.198 px.
SF3 lag table, in pixels:

| Speed | Strength 10 | Strength 40 | Strength 80 |
| --- | ---: | ---: | ---: |
| 40 px/s | 0.6 | 2.4 | 4.8 |
| 200 px/s | 3 | 12 | 24 |
| 800 px/s | 12 | 48 | 96 |

`npm run test:shell`: original C1–C13 pass in light/dark at device scales 1, 1.5, 2.
Only the runner's Chromium launch options were adapted. Source/spec copies are byte-checked
against the guide. Screenshots are generated in results/shell/.

`npm run test:ui`: root and Pages-shaped subpath load, no browser errors, independent
settings and persistence, pressure-dependent raster width, endpoint excluding release,
cancellation, shell undo/redo shortcuts, visible string aid, timed Corpus replay and stop.
An initial UI assertion read a row before the shell's next-frame update; waiting for the
visible update fixed the test. No app behavior was changed to satisfy that assertion.

A local subpath test establishes relative-URL compatibility. It does not establish live
GitHub Pages publication. The repository's Pages API returned 404 during this run; the
workflow and setup instructions are included. Attempting to enable Pages then returned
HTTP 403, `Resource not accessible by integration`; no live deployment was possible with
this connection. Live deployment and real pen acceptance must
be recorded separately. `MANUAL.md` contains the unfilled real-pen worksheet.

### Chapter gaps from building

1. **Units behind the slider.** “A strength from 0 (none) to 100 (the most) ... is easy to
   understand.” Missing: a response-time/radius mapping and a useful low-lag default.
   Add one worked mapping, with units and a statement that the scale is app-specific.
   I chose 0–150 ms, 0–50 px and sketch strength 6; other choices would feel different.
2. **A recipe for a string.** “The pen drags a weight on a string” is an image, not a
   complete algorithm. Add `brush += (pen-brush) × max(0, 1-radius/distance)` with a
   zero-distance guard, then define first-dab, slack and lift behavior. I chose geometric
   projection without an additional averaging queue and a separate aid overlay.
3. **Clocks and report rate.** SF4 requests matching 100/200 Hz results, while the linked
   painter text says “It is applied per sample, not per millisecond.” Make the alternatives
   explicit in the chapter and provide a timestamp policy for a time-based version.
   The replay guidance should also warn that a source timestamp can be a counter: Corpus's
   `at` is not a safe real-time clock for these recordings. I read FORMAT.md and used `arrived`.
4. **The lost endpoint is unknowable.** SF7 says “A stroke whose last sample is dropped ...
   still ends at the pen's last known position”. Define known as the final received contact,
   exclude release coordinates, and state that the missing physical endpoint is unrecoverable.
   The linked catch-up passage helps but the test wording needs this distinction too.
5. **Acceptance fixtures.** SF2/SF8 say “within a set distance” without specifying the
   distance, input motion or default. Supply canonical recordings/synthetic fixtures,
   settling windows and tolerances. Separate numerical correctness from a person's verdict.
   I supplied the explicit thresholds above instead of pretending they came from the text.

## Part 2: teaching and gaps

`TEACHING.md` contains a newcomer explanation and seven short answers. Read back against the
chapter's evidence table and linked numerical experiment. The wording separates time delay
from spatial gap, algorithmic lag from total system latency, and observation from measurement.

1. **Two measured statements are absent.** The issue requests two measured chapter claims,
   but the chapter calls the brand estimate “not measured with instruments” and display
   visibility “Known from experience”. Add two instrumented results with methods, or ask
   the learner to identify that they are missing. I identify the absence and offer two
   computational results from the linked Position Smoothing page, clearly labelled as such.
2. **The universal lag sentence is too broad.** “... so all smoothing adds lag” sits beside
   “Correction after the stroke ... No lag while drawing”. Say that causal live filtering
   delays response; later correction changes the completed line; future-sample filters
   trade positional alignment for lookahead. My explanation names the relevant method.
3. **Slow does not guarantee lag is invisible.** “Slow strokes hide lag”, and the linked
   text's “lag is imperceptible”, need qualifications. Say that slower motion makes a
   fixed time response's spatial gap smaller, while large time constants and string
   dead zones can still be noticeable. I explain the tendency without promising it.

## Part 3: evaluating and reporting gaps

1. **No common human result record.** “Numbers can show lag, but a person with a pen judges
   it.” Add a minimal worksheet with device, driver, browser, scaling, refresh rate, brush,
   settings, test gesture and verdict. Without it, two “feels good” results cannot be
   compared. I supplied MANUAL.md and left it explicitly unrun.
2. **Distinguish what each evidence type proves.** After the SF table, add: “A headless
   path test checks arithmetic; a rendered replay checks integration; a live URL checks
   deployment; physical drawing checks feel. Record each independently.” This avoids a
   passing fixture or local Pages-shaped URL being mistaken for the whole pilot passing.
3. **Timing categories lack boundaries.** There is no chapter timing guidance; the issue
   asks for building/checks/investigation/rework/elapsed. Add a reporting convention with
   actual phase timestamps and estimated active categories, including overlap. My issue
   comments label category durations as estimates rather than instrumented measurements.

## Five chapter changes, ranked

1. Add executable SF fixtures, tolerances and mutations, especially the observable SF7
   endpoint and an uneven-timestamp SF4. That gives a builder a shared definition of passing.
2. Give a worked 0–100 mapping and low-lag default, with physical units and startup rules.
3. Finish the string algorithm specification: projection, first dab, slack, aid and lift.
4. Repair evidence labels and universal claims; supply measured examples or acknowledge
   their absence, and distinguish live filtering from retrospective correction.
5. Add a short replay/real-pen validation recipe, including host versus source clocks and
   a reproducible worksheet. State what automated tests and local hosting cannot prove.

## Time accounting

The independent build was underway before the first recorded clock reading at 12:25 UTC
on 2026-12-15. Intake included the provenance decision. Final issue comments record elapsed
wall time and approximate category totals. No reliable fine-grained timer was available;
these are estimates, and browser checks overlapped documentation. No earlier work in the
original checkout is included in these estimates.

## Delivery status

[App PR #1](https://github.com/TheSevenPens/codex-smoothing-pilot/pull/1) is open.
GitHub CI runs the same three verification commands. Pages enablement is blocked by the
connection's HTTP 403; in repository Settings → Pages, an owner can choose Deploy from a
branch, `codex/issue-142-independent`, root, to publish the review branch. After merging,
use GitHub Actions for the included main-branch deployment workflow.

Approximate active time: Part 1 building 6 min, checks 2 min, investigation 3 min, rework
1 min; Part 2 writing 2 min and source comparison 1 min; Part 3 reporting/deployment
investigation 3 min. Estimated elapsed about 20 min including intake; only the interval
from the first explicit clock capture at 12:25 UTC is directly timestamped. Categories
are estimates and overlap; no previous checkout work is counted.
