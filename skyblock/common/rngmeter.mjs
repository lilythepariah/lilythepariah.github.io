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
	const alpha = p * m;

	const S = (x) => Math.exp(-alpha * (x + x * x));

	const I = (x) => {
		let sum = 0;
		for (let i = 0; i < DEGREE; ++i)
			sum += WEIGHTS[i] * S(POINTS[i] * x);

		return x * sum;
	};

	// for big alphas, the optimal cutoff converges to a limit (~0.809017)
	// I(x) ~ 1/alpha - 2/(alpha^2) + 12/(alpha^3) - 120/(alpha^4) + ...
	// resummed with [2/2] pade for better behavior at lower alphas
	if (alpha > 12.9) {
		const y = 1 / alpha;
		const y_sq = y * y;
		const R = (0.5 + 14 * y + 66 * y_sq) / (1 + 24 * y + 60 * y_sq);
		const x = (1 + Math.sqrt(9 - 8 * R)) * 0.25;
		const ix = I(x);

		return [
			x,
			m * I(1),
			m * (ix + S(x) * (1 - x)) / (1 + alpha * ix * (1 - x))
		]
	}


	let x = 0.6;
	let ix = I(x);
	let sx = S(x);

	const g = (x, ix, sx) => (1 - x) * (1 + 2 * x) * (1 - alpha * ix) - (ix + (1 - x) * sx);

	let gx = g(x, ix, sx);

	let lo = 0.5, hi = 0.809017;
	for (let i = 0; ++i < 16 && Math.abs(gx) >= 1e-14;) {
		const gpx = (1 - 4 * x) * (1 - alpha * ix); // g'(x)
		const step = Math.abs(gpx) > 1e-15 ? x - gx / gpx : (lo + hi) * 0.5;

		ix = I(x = step > lo && step < hi ? step : (lo + hi) * 0.5);
		(gx = g(x, ix, sx = S(x))) > 0 ? lo = x : hi = x;
	}

	return [
		x,
		m * I(1),
		m * (ix + sx * (1 - x)) / (1 + alpha * ix * (1 - x))
	];
};