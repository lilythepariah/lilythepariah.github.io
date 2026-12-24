import { optimal_cutoff } from "../common/rngmeter.mjs";

// stolen from damage exacter for now
// todo: make this a util idk bleh

const $ = (selector) => document.querySelector(selector);
const $fn = (selector, fn) => document.querySelectorAll(selector).forEach(fn);

const force_integer = (e) => e.addEventListener("input", () => {
	e.value = e.value.replace(/[^\d]/g, "");
});

const force_decimal = (e) => e.addEventListener("input", () => {
	e.value = e.value.replace(/[^\d.]/g, "")
		.match(/^\d*\.?\d*/)[0]
		.replace(/^0+(?=\d)/, "")
		.replace(/^\./, "0.");
});

const input_drop_chance = $("#drop_chance");
const input_meter_per_trial = $("#meter_per_trial");
const input_max_meter = $("#max_meter");

const output_cutoff = $("#cutoff");
const output_average_trials = $("#average_trials");
const output_average_trials_optimal = $("#average_trials_optimal");

const render_output = (x, y, z) => {
	output_cutoff.textContent = Math.ceil(x);
	output_average_trials.textContent = y.toFixed(3);
	output_average_trials_optimal.textContent = z.toFixed(3);
}

const render_default = () => {
	output_cutoff.textContent = "/";
	output_average_trials.textContent = "/";
	output_average_trials_optimal.textContent = "/";
}


const on_change = () => {
	const p = (+input_drop_chance.value) * 0.01;
	const required_score = +input_max_meter.value;
	const m = required_score / +input_meter_per_trial.value;

	if (m == NaN || m == Infinity) return render_default();

	const [x, y, z] = optimal_cutoff(p, m);

	render_output(x * required_score, y, z);
}


force_decimal(input_drop_chance);
force_integer(input_meter_per_trial);
force_integer(input_max_meter);

[input_drop_chance, input_max_meter, input_meter_per_trial].forEach((e) => e.addEventListener("change", on_change));