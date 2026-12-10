const $ = (selector) => document.querySelector(selector);
const $fn = (selector, fn) => document.querySelectorAll(selector).forEach(fn);

const mq = matchMedia("(max-width: 900px)");
const mobile = () => mq.matches;

const preview         = $("#preview");
const backdrop        = $("#backdrop");
const preview_image   = preview.querySelector("img");
const preview_caption = preview.querySelector(".caption");
const preview_close   = $("#preview_close");
const lightbox        = $("#lightbox");
const lightbox_image  = $("#lightbox_img");

function open_dialog() {
	preview.classList.add("open");
	backdrop.classList.add("show");
}

function close_dialog() {
	preview.classList.remove("open");
	backdrop.classList.remove("show");
}

function open_lightbox() {
	lightbox_image.src = preview_image.src;
	lightbox.classList.add("show");
}

function close_lightbox() {
	lightbox.classList.remove("show");
}	

{
	let hints_data;

	fetch("./hints.json")
		.then(response => {
			if (!response.ok)
				throw new Error(`HTTP error! Status: ${response.status}`);
			return response.json();
		})
		.then(data => { hints_data = data; });
	
	function show_preview(item) {
		preview_image.src = `hints_img/${item}.webp`;
	
		// this rebuilds the tree every time which is quite expensive but whatever its like 2 dom elements so like meh
		let hint = hints_data[item];
		if (hint)
			preview_caption.innerHTML = `<h3>${hint.heading}</h3>${hint.paragraph || ""}`;
	
		if (mobile()) open_dialog();
	}
}

{
	const COLOR_ORDER = [
		"#fff",
		"#fff",
		"#ffff55",
		"#ffaa00",
		"#ff5555",
		"#ff5555",
	];

	const COLOR_ORDER_LENGTH = COLOR_ORDER.length;
	const NUMBER_FORMATTER = new Intl.NumberFormat("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	});

	const damage_splash = (damage) => {
		let spans = [];
	
		for (let s = `✧${NUMBER_FORMATTER.format(Math.round(damage))}✧`, i = 0; i < s.length; ++i) {
			let span = document.createElement("span");
			span.textContent = s[i];
			span.style.color = COLOR_ORDER[i % COLOR_ORDER_LENGTH];
			spans.push(span);
		}
	
		return spans;
	}

	const damage_sprite  = $("#damage_sprite");
	function render_damage_splash(damage) {
		damage_sprite.replaceChildren(...damage_splash(damage));
	}
}

{
	const solution_text  = $("#solution_text");
	const solution_panel = $("#solution_panel");

	const icon_str = "/resources/skyblock/stat_icons/strength.webp";
	const icon_cd  = "/resources/skyblock/stat_icons/crit_damage.webp";
 
	const pool = [];

	const e = (c, type) => {
		const e = document.createElement(type || "div");
		c && e.classList.add(c);
		return e;
	};


	/*
	 * 	<div class="panel_row">
	 *		<div class="label">bizarre</div>
 	 *		<div class="solution_answer">
	 *			<div><div>30</div><img class="stat_icon" src="./resources/skyblock/stat_icons/strength.webp"></div>
	 *			<div><div>140</div><img class="stat_icon" src="./resources/skyblock/stat_icons/crit_damage.webp"></div>
	 *		</div>
	 *	</div>
	 */
	const row = () => {
		const panel_row = e("panel_row");

		const label = e("label");
		const answer = e("solution_answer");

		const r0 = e(); const str_text = e(); r0.appendChild(str_text); r0.appendChild(e("stat_icon", "img")).src = icon_str;
		const r1 = e(); const cd_text  = e(); r1.appendChild(cd_text);  r1.appendChild(e("stat_icon", "img")).src = icon_cd;

		answer.append(r0, r1);
		panel_row.append(label, answer);

		return {row : panel_row, values : (a, b, c) => {
			label.textContent = a;
			str_text.textContent = b;
			cd_text.textContent = c;
		}};
	};

	const get_solution_text = (size) => {
		if (size == 0) return "there are no solutions.";
		if (size == 1) return "there is at least 1 solution.";
		return `there are at least ${size} solutions.`;
	};

	let rendered = solution_panel.children.length - 1;
	function render_solutions(solutions) {
		let size = solutions.length;

		solution_text.textContent = get_solution_text(size);

		solutions.forEach((s, i) => (pool[i] ??= row()).values(s.name, s.str_tuning, s.cd_tuning));

		while (rendered > size) pool[--rendered].row.remove();
		while (rendered < size) solution_panel.append(pool[rendered++].row);
	}
}


{
	let pc;

	fetch("/resources/skyblock/accessory_powers.json")
		.then(response => {
			if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
			return response.json();
		})
		.then(data => {
			pc = {
				names:          data.map(p => p.name),
				multiplier_str: Float64Array.from(data, p => p.multiplier_str),
				multiplier_cd:  Float64Array.from(data, p => p.multiplier_cd),
				bonus_str:      Float64Array.from(data, p => p.bonus_str),
				bonus_cd:       Float64Array.from(data, p => p.bonus_cd),
				length: data.length,
			};
			update();
		});

	const get_ap_multiplier = (ap) => 29.97 * Math.log(0.0019 * ap + 1) ** 1.2;

	function solve(str, cd, str_mult, cd_mult, dmg_bonus, ap, tp, damage, desired_damage) {
		const results = [];

		const WEAPON_DAMAGE     = damage + 5;
		const AP_MULTIPLIER     = get_ap_multiplier(ap);
		const INV_DAMAGE_MULT   = 1 / (WEAPON_DAMAGE * (1 + dmg_bonus));
		const INV_STR_MULT      = 1 / str_mult;
		const INV_CD_MULT       = 1 / cd_mult;
		const TARGET_HI         = desired_damage + 1;
		const Q_low             = 10000 * desired_damage * INV_DAMAGE_MULT;
		const Q_high            = 10000 * TARGET_HI     * INV_DAMAGE_MULT;
		const Ql_cd             = Q_low  * INV_CD_MULT;
		const Qh_cd             = Q_high * INV_CD_MULT;
		const OFFSET_BASE       = 100 * INV_CD_MULT;

		for (let i = 0; i < pc.length; ++i) {
			const STR_PRE_MULT = str + AP_MULTIPLIER * pc.multiplier_str[i] + pc.bonus_str[i];
			const CD_PRE_MULT  = cd  + AP_MULTIPLIER * pc.multiplier_cd[i]  + pc.bonus_cd[i];

			const C0     = str_mult * STR_PRE_MULT + 100;
			const D0     = cd_mult  * CD_PRE_MULT  + 100;
			const offset = OFFSET_BASE + CD_PRE_MULT;

			let K_low = 0, K_high = tp;

			const negC0_over_str_mult = -C0 * INV_STR_MULT;

			if (negC0_over_str_mult >= 0) {
				const b = Math.floor(negC0_over_str_mult) + 1;
				if (b > K_low) K_low = b;
			}
			if (D0 > 0) {
				const b = Math.floor((Q_high / D0 - C0) * INV_STR_MULT);
				if (b < K_high) K_high = b;
			}


			if (K_low > K_high) continue;


			if (offset > 0) {
				const inv_off = 1 / offset;
				const Kz_min  = Math.max(K_low, Math.ceil ((Ql_cd * inv_off - C0) * INV_STR_MULT));
				const Kz_max  = Math.min(K_high, Math.floor((Qh_cd * inv_off - C0) * INV_STR_MULT), tp);
				if (Kz_min <= Kz_max) {
					results.push({ name: pc.names[i], str_tuning: Kz_min, cd_tuning: 0 }); continue;
				}
			}

			const T = tp + offset;
			if (T <= 0) continue;

			const a_q = str_mult;
			const b_q = C0 - a_q * T;
			const c_q = Ql_cd - C0 * T;
			const disc_q = b_q * b_q - 4 * a_q * c_q;
			if (disc_q < 0) continue;

			const sqrt_disc = Math.sqrt(disc_q);
			const inv_2a    = 0.5 / a_q;
			let K_start = Math.max(K_low,  Math.ceil ((-b_q - sqrt_disc) * inv_2a));
			let K_end   = Math.min(K_high, Math.floor((-b_q + sqrt_disc) * inv_2a), tp);
			if (K_start > K_end) continue;

			if (offset > 0) {
				const K_A = Math.floor((Qh_cd / offset - C0) * INV_STR_MULT);
				if (K_A < K_end) K_end = K_A;
				if (K_start > K_end) continue;
			}

			let S = C0 + str_mult * K_start;
			for (let K = K_start; K <= K_end; ++K, S += str_mult) {
				const INV_S = 1 / S;
				const U = Qh_cd * INV_S - offset;
				if (U < 0) break;

				const k_cd = Math.ceil(Ql_cd * INV_S - offset);
				if (k_cd <= Math.floor(U) && k_cd <= tp - K) {
					results.push({ name: pc.names[i], str_tuning: K, cd_tuning: k_cd });
					break;
				}
			}
		}
		return results;
	}
}


// wiring
preview_image.addEventListener("click", () => !mobile() && open_lightbox());
preview_close.addEventListener("click", (e) => { close_dialog(); e.stopPropagation(); });
backdrop.addEventListener("click", close_dialog);
lightbox.addEventListener("click", close_lightbox);
mq.addEventListener("change", () => { close_dialog(); close_lightbox();});

[...$("#toggle_rows").children, ...$("#input_rows").children].forEach((row) => 
	(row.querySelector(".label") || row.querySelector("label")).addEventListener("click", 
		() => show_preview(row.querySelector("label").htmlFor)
	)
);

{
	const force_integer = (e) => e.addEventListener("input", () => {
		e.value = e.value.replace(/[^\d]/g, "");
	});

	const force_decimal = (e) => e.addEventListener("input", () => {
		e.value = e.value.replace(/[^\d.]/g, "")
			.match(/^\d*\.?\d*/)[0]
			.replace(/^0+(?=\d)/, "")
			.replace(/^\./, "0.");
	});

	$fn(".input_element_integer", force_integer);
	$fn(".input_element_number", force_decimal);
}

{
	const base_strength = $("#base_strength");
	const percentage_strength = $("#percentage_strength");
	const base_crit_damage = $("#base_crit_damage");
	const percentage_crit_damage = $("#percentage_crit_damage");
	const percentage_damage_bonus = $("#percentage_damage_bonus");
	const accessory_power = $("#accessory_power");
	const tuning_points = $("#tuning_points");
	const damage = $("#damage");
	const final_damage = $("#final_damage");
	const has_radio = $("#has_radio");

	const on_change = () => render_solutions(solve(
		+base_strength.value,
		+base_crit_damage.value,			 
		+percentage_strength.value / 100 + 1, 
		+percentage_crit_damage.value / 100 + 1, 
		+percentage_damage_bonus.value / 100, 
		+accessory_power.value,
		+tuning_points.value, 
		+damage.value + (has_radio.checked * $("input[name='bt_ring']:checked").value), 
		+final_damage.value,
	));

	[
		base_strength, 
		percentage_strength, 
		base_crit_damage, 
		percentage_crit_damage, 
		percentage_damage_bonus, 
		accessory_power, 
		tuning_points, 
		damage,
		final_damage,
		has_radio,
		$("#bt_ring_no"),
		$("#bt_ring_t1"),
		$("#bt_ring_t2"),
	].forEach((e) => e.addEventListener("change", on_change));

	final_damage.addEventListener("change", () => render_damage_splash(final_damage.value));
}

function update() {
	$("#final_damage").dispatchEvent(new Event("change"));
}

/** FOR TESTING
render_damage_splash(333333);

setTimeout(() => {
	render_solutions(solve(1355.25, 667, 1.0675, 1.0175, 5, 2206, 300, 662, 676767));
}, 1100)
*/