/*
import numpy as np
t, w = np.polynomial.legendre.leggauss(16)
p = (t + 1.0) / 2.0
w = w / 2.0
print("const NODES = new Float64Array([" + ", ".join(f"{v:.15f}" for v in p) + "]);")
print("const WEIGHTS = new Float64Array([" + ", ".join(f"{v:.15f}" for v in w) + "]);")
*/
const POINTS = new Float64Array([
	0.005299532504175, 0.027712488463384, 0.067184398806084, 0.122297795822499,
	0.191061877798678, 0.270991611171386, 0.359198224610371, 0.452493745081181,
	0.547506254918819, 0.640801775389629, 0.729008388828614, 0.808938122201322, 
	0.877702204177502, 0.932815601193916, 0.972287511536616, 0.994700467495825
]);
const WEIGHTS = new Float64Array([
	0.013576229705877, 0.031126761969324, 0.047579255841246, 0.062314485627767, 
	0.074797994408288, 0.084578259697501, 0.091301707522462, 0.094725305227534, 
	0.094725305227534, 0.091301707522462, 0.084578259697501, 0.074797994408288, 
	0.062314485627767, 0.047579255841246, 0.031126761969324, 0.013576229705877
]);
const DEGREE = 16;

/**
 * calculates the optimal threshold for toggling rng meter
 * 
 * @param {number} p - drop chance per trial
 * @param {number} m - trials to fill meter
 * @returns {number[]} `[optimal_cutoff_percentage, average_trials_per_item_if_always_toggled, average_trials_per_item_if_toggled_optimally]`
 * 
 * @see https://hypixel.net/threads/the-optimal-strategy-for-rng-meter-use-high-effort.6173031/
 */
export const optimal_cutoff = (p, m) => {
	const a = p * m;
	const S = x => Math.exp(-a * (x + x * x));
	const I = x => x * WEIGHTS.reduce((s, w, i) => s + w * S(POINTS[i] * x), 0);

	let x = 0.6;
	if (a > 12.9) {
		const y = 1 / a, y2 = y * y;
		const R = (0.5 + 14 * y + 66 * y2) / (1 + 24 * y + 60 * y2);
		x = (1 + Math.sqrt(9 - 8 * R)) * 0.25;
	} else {
		let ix = I(x);
		let sx = S(x);

		const g = (x, ix, sx) => (1 - x) * (1 + 2 * x) * (1 - a * ix) - (ix + (1 - x) * sx);

		let gx = g(x, ix, sx);

		let lo = 0.5, hi = 0.809017;
		for (let i = 0; ++i < 16 && Math.abs(gx) >= 1e-14;) {
			const gpx = (1 - 4 * x) * (1 - a * ix); // g'(x)
			const step = Math.abs(gpx) > 1e-15 ? x - gx / gpx : (lo + hi) * 0.5;

			ix = I(x = step > lo && step < hi ? step : (lo + hi) * 0.5);
			(gx = g(x, ix, sx = S(x))) > 0 ? lo = x : hi = x;
		}
	}

	const x_star = x;
	const ix_star = I(x_star);
	const sx_star = S(x_star);

	return [
		x,
		m * I(1),
		m * (ix_star + (1 - x_star) * sx_star) / (1 + a * (1 - x_star) * sx_star)
	];
}