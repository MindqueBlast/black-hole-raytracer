# Research implementation and validation log (2026-12-13)

Scope: the five-phase research plan and monograph (Chapters V–IX, §§24–27).
This log documents implementation, numerical measurements, and verification
status as of December 13, 2026. Oral derivation checks are recorded separately
from software validation.

## Initial verification status

| Research milestone | State | Evidence |
|---|---|---|
| Phase 1 / M1–M9 | Oral derivation checks outstanding | Two independent cold derivations required; not assessed by software tests. |
| P2.1 precision | Implemented | Explicit highp float; runtime precision queried and included in JSON. Binary32 spacing at 1 is 2^-23 (~1.19e-7); roundoff is half that. Random-walk estimates are heuristic, not guarantees. |
| P2.2 units | Implemented | UI length values in r_s; disk inner radius >= 3 r_s; internal geometric units and all conversions in snapshot sidecars. Scale changes with mass; normal geometry is homologous. |
| P2.3 reference | Implemented and executed | Float64 scalar RK4 in src/physics/validation.js; bounded step and budget, h and C drift, actual endpoint tail correction, true asymptotic b. |
| P2.4 worker | Implemented, build verified | Module worker, progress, cancellation and error handling. Browser execution unverified. |
| P2.5 panel/export | Implemented, build verified | Buttons T1/T2/T3/T5, run all, results, tables, JSON/CSV and SVG plots. Browser interaction unverified. |
| P2.6 T4 | Implemented, source/build verified | Energy and relative angular momentum maps, shared logarithmic color legend, disk disabled, snapshot mode metadata. Runtime WebGL not verified. |
| P2.7 cross-check | Implemented, source/build verified | GPU 1x1 RGBA8 probe and same launch float64 CPU comparison; fine-step reference alongside; outcome and wrapped outgoing angle. Runtime measurements outstanding. |
| Phase 3 T1/T2/T3/T5 | Measured | docs/research-results/numeric-validation.json |
| Phase 3 T4 | Pending runtime | WebGL exports of both maps and accompanying metadata required. |
| Phase 4 F2/F3/F5 | Generated | SVG plots in docs/research-results; residual is separate SVG. |
| Phase 4 F1/F4 | Pending runtime | Inclined scene and both T4 maps at identical camera settings; F1 annotation after visual inspection. |
| Phase 5 paper | Not started | Methods and four CPU results available; GPU claims pending runtime data. |

## Measured defaults

- T1: max transverse deviation 0.
- T2: fitted residual exponent 2.03110 over all five weak-field samples;
  final pair 2.00825; extrapolated coefficient 11.78016135 versus 11.78097245.
- T3: b_c = 2.5980762113535762 r_s versus 2.598076211353316;
  relative difference 1.00165e-13, 51 actual bisections before binary64
  midpoint stagnation. Bracket width 4.44e-16 is not the physical error bound.
  The observed agreement is for this run only; refinement of step size and
  launch distance is necessary to quantify systematic error.
- T5: slope 3.9819981 (target 4) from five step scales; reference epsilon .0005.

The work-plan launch listing assumes a unit horizontal velocity at finite radius;
its impact parameter is only approximately b, and an x>0 termination check
can miss strong deflection. The reference instead fixes h=-b and Cartesian
energy C=1/2, detects outward radial escape, and numerically integrates the
remaining angular tail at both actual endpoint radii. The zero-force case
retains exactly horizontal motion. This removes two finite-distance artifacts.

## GPU caveats

The probe compares identical rounded launch states at finite distance, using
the renderer's step rule (400 steps) and a finer float64 fixed-step baseline.
The fine reference is not the asymptotic T2 experiment. The RGBA8 direction
encoding has approximately 9.59e-5 rad resolution; drift is log-quantized.
Differences from the fine baseline combine precision, discretization, step
budget and endpoint overshoot. Same-step comparison helps isolate precision.
The two conservation maps include exhausted rays and report max sampled
local invariant drift, not trajectory error; bright rings are a hypothesis
to test rather than an observation to assert without images.

At this initial verification stage, headless Chrome debugging and the browser's
localhost connection were unavailable. GPU measurements and deployment were
therefore still pending; subsequent production checks are recorded below.

## Reproduce

    npm test
    npm run build
    node scripts/run-validation.js
    npm run dev

On a WebGL-capable browser open the local site. Use Research validation lab
for the numeric suite and CPU/GPU probe. Select energy and momentum maps
under Rendering, capture via Snapshot (PNG + metadata), and retain the same
camera for the normal image and maps. Use the JSON results rather than
copying rounded table entries. Note actual hardware/driver, highp precision,
resolution, inclination and disk extent in the paper.

### Refinement checks performed

The additional runs in `refinement-checks.json` show that the threshold
changes by about 1.46e-13 r_s when D changes from 100000 to 10000 at the
same epsilon (0.0003). At D=10000, halving epsilon to 0.00015 changes
the result by about 4.44e-15 r_s. The three observed relative errors
range from 4.20e-14 to 1.00e-13. These checks support the reported agreement
but are not a rigorous interval bound. Halving T2 epsilon gives final pair
exponent 2.00824806 and extrapolated coefficient 11.78012758.
Halving the T5 reference step produces order 3.97995929.

## Live production verification (2026-12-13)
The deployed app at https://black-hole-raytracer.vercel.app completed the
numeric suite and the CPU/GPU probe; see research-results/browser-validation.json.
Fragment highp precision: 23 fractional bits, range exponent 127. GPU and
fine Float64 reference agreed on all 14 outcomes. Same-step CPU/GPU disagreed
for one rounded critical launch (CPU exhausted, GPU captured; fine reference
captured). Max escaped-ray wrapped-angle difference vs fine reference:
0.0011335001537282616 rad, at the +0.001 offset. This result is limited to the
sampled launches.
GPU log-encoded energy drift samples range approximately 2.32e-7 to 3.12e-6.
The WebGL backend/hardware identity was not established.
The browser showed both T4 modes, but snapshot delivery did not reach Downloads.
The disk density taper used undefined reversed smoothstep edges. A follow-up
fix replaces that taper with a defined equivalent and introduces a documented
display-only disk exposure (not a calibrated photometric model). The diagnostic
maps and probe bypass this display operation. PNG and matching metadata are now
separate download actions so the browser does not block a bundled export.

### Phase 4 complete: figure assets from production

Final production revision `eea32adb0298f4ebd973f08244b6eecef390a369`, Vercel READY.
The corrected renderer and independent PNG/JSON snapshot actions were exercised
on the live site. F1, F4-energy and F4-angular-momentum are 1381 x 799, all at
M=1 (geometric), camera 9 r_s, inclination 32 degrees above the disk plane,
disk 3–7.5 r_s, orbit 0, escape radius 18 r_s, max 400 steps. Time was frozen
and identical across all three PNG sidecars. F1 and F4 have publication
composites in PNG and SVG; raw PNGs are retained separately. F2, F3 and F5
are vector SVGs based on the numeric data. Nothing was synthetically drawn
in place of the shader render. The maps show subtle circular structure near
the capture boundary rather than a dramatic brightness spike; the h-relative
map also has a central feature where h0 is small. These images alone do not
measure trajectory accuracy. No browser console errors were observed; the
Three.js Clock deprecation warning is nonfatal. Browser validation records
the precision and results, but hardware/driver identity remains unknown.

The production checks supersede the initial pending states for P2.4–P2.7,
Phase 3 and Phase 4. Phase 1 oral derivation checks remain separate from
software validation.
