# Black Hole Observatory

Interactive WebGL visualization of a **Schwarzschild** black hole with a thin
accretion disk, backed by an independent CPU reference integrator and analytic
tests.

This is a computational-astrophysics teaching / research-prototype tool:
spatial null orbits are integrated with a documented Cartesian reduction of the
Schwarzschild Binet equation. It is **not** a Kerr renderer and **not** a full
general-relativistic radiative-transfer code.

## Quick start

```bash
npm ci
npm run dev
```

Open the printed local URL (Vite default: `http://localhost:5173/`).

```bash
npm test          # CPU physics + shader source contract
npm run build     # production bundle → dist/
npm run preview   # serve the production build
```

## What the simulation does

1. Each pixel shoots a ray from a finite camera.
2. The ray is integrated with RK4 under
   \(\mathbf{a} = -3M h^2 \mathbf{p}/r^5\).
3. Segments are classified as captured, disk-intersecting, escaped, or exhausted.
4. Disk pixels use a circular-orbit frequency factor and a color-mapped emission model.
5. Escaped rays sample a procedural starfield; exhausted rays do not.

Details, assumptions, and citations: [docs/physics.md](docs/physics.md).

## Project layout

| Path | Role |
|------|------|
| `src/physics/geodesic.js` | CPU RK4 reference, impact parameters, termination |
| `src/physics/disk.js` | ISCO clamps, \(g\)-factors, emission helpers |
| `src/physics/model.js` | Model id / version constants |
| `src/shader.js` | GPU fragment shader (same physical model) |
| `src/main.js` | Three.js host, controls, PNG+JSON export |
| `src/ui/` | Theme, guided tour, toast, storage helpers |
| `tests/` | `node:test` analytic benchmarks |
| `docs/physics.md` | Derivation and limitations |

## Interface

- **Themes:** System (default), Light, or Dark — preference stored in `localStorage` as `bho-theme`. Changing the theme does not alter the scientific render.
- **Guided tour:** First visit shows a welcome modal. Use **Help** to replay. Progress keys: `bho-tour-done`, `bho-hint-camera`.
- **Astrophysics Guide:** Educational accordion (lensing, ray marching, horizon/Doppler) lives on [`guide.html`](./guide.html) so the simulator stays compact. Open it from **Guide** in the header.
- **Snapshot:** Downloads a PNG; Snapshot JSON exports its matching physical parameters.

## Reproducing a snapshot

**Snapshot** and **Snapshot JSON** download respectively:

1. `schwarzschild-raytrace-<timestamp>.png` — the framebuffer
2. `schwarzschild-raytrace-<timestamp>.json` — sidecar with
   - model id and app version
   - mass, disk radii, Doppler / horizon flags
   - camera distance, tilt, orbit
   - escape radius, max steps, integrator label
   - resolution scale and pixel size
   - presentation-only fields (swirl, blackbody scale, time)

Use **Import JSON** in Observe to load either format of the Schwarzschild v1 sidecar.
**Share scene** creates a URL that opens paused at the saved time.
**Large PNG** renders a 2,400-pixel long edge on demand. Its sidecar retains the
scene scale and records the actual output resolution.

## Tests

```bash
npm test
```

CPU analytic / classification coverage includes photon-sphere balance at
\(r=3M\), capture/escape across \(b_c = 3\sqrt{3}M\) (fixed and adaptive steps),
mass scaling, horizon-off singularity cutoff, weak-field deflection vs
Bodenner & Will (2003), RK4 Cauchy refinement, angular-momentum drift, disk
\(g\)/\(T\) identities, export metadata schema, and a **source-level** shader
contract (mass-dependent acceleration, shared step coefficients, exhausted rays
do not sample the starfield).

See the verification matrix in [docs/physics.md](docs/physics.md). Runtime GPU
pixels are **not** compared in CI.

## Known limitations

- Euclidean camera directions at finite \(r_{\mathrm{cam}}\) (\(O(M/r_{\mathrm{cam}})\) sky error).
- Spatial ODE only; not a four-momentum null geodesic integrator.
- Disk hits and artistic swirl live on the GPU path; CPU `integrate()` classifies capture/escape/exhausted only.
- Disk model is thin, circular, and color-mapped — not GR radiative transfer.
- `SINGULARITY_CUTOFF = 0.1` is absolute (does not scale with \(M\)) when horizon cutoff is off.
- GPU float32 vs CPU float64 differences are expected.
- No automated per-ray GPU readback comparison in CI.

## License

See the repository license file if present; otherwise treat as the upstream
project’s license.

## Research validation lab

The Research Lab includes the work-plan T1/T2/T3/T5 float64 experiments,
with worker progress, result export and downloadable plots. Rendering offers
T4 energy and angular momentum maps; the lab also has a GPU/CPU angle and
termination probe. The interface displays lengths in Schwarzschild radii;
snapshots include the internal geometric values as well as normalized values.

Run `node scripts/run-validation.js` to reproduce the numeric measurements
and SVGs in `docs/research-results/`. See [work-plan audit](docs/work-plan-audit.md)
for the status of each requirement, numerical conventions, and unverified
GPU experiments.


## Site routes

The Vite build emits Home, Observe, Research, Research Lab, Trajectory Explorer,
Guide, and Reproducibility as static pages. The original renderer and benchmark
parameters are preserved. The explorer collects actual RK4 coordinates with a
worker and labels the ideal prediction separately from the finite numeric result.

The Research page serves the December 2026 manuscript and original datasets.
Add verified arXiv and DOI links in `src/publication.js` when those records exist,
and update the BibTeX download when publication details change.
