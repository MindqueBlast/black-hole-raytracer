# Figure set and captions

All image panels are from an actual WebGL production render, not a generated
illustration. The numerical plots are derived from the saved Float64 results.
Original captures and JSON metadata remain in this directory.

| Figure | Use in manuscript | Caption |
|---|---|---|
| 1 | F1-annotated.png | Inclined Schwarzschild spatial ray trace at 32 degrees above disk plane. Camera radius 9 r_s; disk inner and outer radii 3 and 7.5 r_s, respectively; 1381 x 799 pixels. Dark capture shadow, narrow lensed emission and disk brightness asymmetry are indicated. Color is visualization-only; the luminous ring is not a direct image of the event horizon. |
| 2 | F2-capture.svg | Outcomes of the Float64 capture-threshold bisection, compared with exact critical impact parameter sqrt(27)/2 r_s. Observed relative difference 1.00165e-13; refinement checks bound neither all errors nor the GPU result. |
| 3a | F3-deflection.svg | Total deflection angle versus impact parameter in units of M, compared with the leading weak-field approximation 4M/b. |
| 3b | F3-residual.svg | Weak-field residual alpha - 4M/b, with fitted exponent magnitude 2.03110 across five samples and final pair 2.00825, approaching the predicted inverse-square law. |
| 4 | F4-conservation.png | Maximum sampled absolute Cartesian invariant C drift and relative h drift across camera rays, same camera as F1 with disk disabled. Shared logarithmic color scale [1e-12,1]; includes exhausted rays. Relative h is sensitive near h=0. Subtle concentric structure occurs near the capture shadow; maps do not provide a direct bound on trajectory error. |
| 5 | F5-convergence.svg | Absolute angular error versus RK4 step scale. Observed slope 3.981998, approaching the fourth-order reference slope. |

Runtime measurement: `browser-validation.json` contains T1, T2, T3, T5 and
P2.7 from the live app. Fourteen GPU launch outcomes matched the fine-step
Float64 reference; one same-step CPU/GPU disagreement was recorded at the
critical launch. Maximum escaped angular difference to fine reference was
0.0011335001537282616 rad. The comparison is for the sampled launch states,
not a global error guarantee. Renderer hardware/driver identity was not established.
