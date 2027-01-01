# Black Hole Observatory

Black Hole Observatory is an interactive WebGL ray tracer for a nonrotating Schwarzschild black hole surrounded by a thin accretion disk. It includes a Float64 trajectory explorer, a research lab, and the research behind the Hexagon preprint *Schwarzschild Ray Tracing: Numerical Validation of Photon Orbits Near the Capture Threshold* by Aaditya Sahu.

[Open the observatory](https://black-hole-raytracer.vercel.app/) · [Hexagon preprint](https://hexagonmath.org/2612.12532v1) · [Preprint PDF](https://hexagonmath.org/pdf/2612.12532v1) · [Reproduce the results](https://black-hole-raytracer.vercel.app/reproducibility.html)

![Inclined accretion disk and capture shadow from the observatory renderer](public/research/F1-render.png)

## Run locally

Use Node.js 22.12 or newer with WebGL 2 support in your browser.

```sh
npm ci
npm run dev
npm test
npm run build
```

Vite prints the local development URL. Use `npm run preview` to serve the production build from `dist/`.

## Explore the observatory

- **Observe** renders the scene with the GPU shader. Change the camera, disk, and diagnostic mode, then share a scene URL or export a PNG and its JSON sidecar. Import saved scene JSON to restore the camera and render settings.
- **Trajectory Explorer** integrates a single photon path with Float64 RK4 and compares the numerical outcome with the theoretical capture threshold.
- **Research Lab** runs live numerical checks and shows the archived results separately. Live tests provide downloadable JSON, CSV, and SVG plots.
- **Research**, **Guide**, and **Reproducibility** link to the preprint and contain the figure gallery, model assumptions, and instructions.

## Research and reproducibility

The GPU integrates the Cartesian Schwarzschild spatial null-orbit equation with RK4. The disk visualization uses circular-orbit frequency shifts and illustrative temperature, texture, and exposure. The camera uses Euclidean launch directions at finite radius. The model omits black hole spin, photon arrival times, fluid dynamics, and full radiative transfer.

In the recorded Float64 tests, the capture threshold differed from the analytical value by roughly 10⁻¹³ relative, the extrapolated second-order deflection coefficient was 11.78016, and the convergence slope was 3.982. The GPU agreed with the fine CPU reference on 14 of 14 sampled outcomes. One outcome differed in the same-step comparison near the critical launch. These results describe the tested cases. The GPU render uses a separate step budget, so the Float64 threshold agreement does not establish image-wide accuracy.

| Download | Contents |
| --- | --- |
| [Preprint PDF](https://hexagonmath.org/pdf/2612.12532v1) | Hexagon version 1, posted December 31, 2026 |
| [Numerical validation](docs/research-results/numeric-validation.json) | Archived Float64 tests |
| [Browser validation](docs/research-results/browser-validation.json) | Archived browser tests and CPU/GPU comparison |
| [Refinement checks](docs/research-results/refinement-checks.json) | Sensitivity to launch distance and step scale |
| [Figures and scene settings](docs/research-results/) | Plots, render captures, and snapshot sidecars |

The command `node scripts/run-validation.js` reproduces the numerical experiments. See [model derivation and limitations](docs/physics.md) and [figure captions](docs/research-results/FIGURES.md) for details.

## Citation

The preprint was posted on Hexagon on December 31, 2026 ([`hexagon:2612.12532v1`](https://hexagonmath.org/2612.12532v1)). Cite the software or preprint using [CITATION.cff](CITATION.cff), or download the [preprint BibTeX entry](public/research/schwarzschild-ray-tracing.bib).

## License

Original software is released under the [MIT License](LICENSE). Third-party dependencies and bundled fonts remain under their respective licenses (see [font license notices](public/type/)). The Hexagon preprint has its own CC BY 4.0 license; cite the paper separately from the software.
