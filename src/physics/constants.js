/**
 * Shared numeric contract for CPU integrator and GPU shader source checks.
 * Keep GLSL literals in src/shader.js aligned with these values.
 */

/** Default RK4 step budget for camera rays (matches the GPU shader). */
export const DEFAULT_MAX_STEPS = 400;

/** Color-scale reference temperature for bolometric weighting (K). */
export const T_REF = 6000;

/**
 * Soft singularity cutoff when the horizon test is disabled.
 * Absolute length in geometric units — does NOT scale with M.
 */
export const SINGULARITY_CUTOFF = 0.1;

/** suggestedStep: Δλ = clamp(STEP_COEFF * (r − STEP_HORIZON_FRAC * rs_eff), …) */
export const STEP_COEFF = 0.075;
export const STEP_HORIZON_FRAC = 0.95;
export const STEP_MIN_FACTOR = 0.012;
export const STEP_MAX_FACTOR = 0.25;
export const MASS_EPSILON = 1e-6;

/** Human-readable ODE label for exports and UI. */
export const ACCELERATION_LABEL =
  'a = -3 M h^2 p / r^5 (Cartesian Schwarzschild spatial)';

/** Camera distance below this multiple of M is outside the loosely validated far-field regime. */
export const VALIDATED_CAM_OVER_M = 10;

/** UI mass slider extremes (must match index.html #slider-mass). */
export const MASS_SLIDER_MIN = 0.1;
export const MASS_SLIDER_MAX = 2.5;
