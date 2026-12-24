const CACHE_TIMEOUT = 1000 * 60 * 5;
const COFL_API = "https://sky.coflnet.com/api";

export const BAZAAR  = 1;
export const AUCTION = 2;

import { items } from "./get_item.mjs";

/**
 * @type {(item_id: string) => Promise<{bz_sell?: number, bz_buy?: number, ah_lb?: number}>}
 */
export let get_value; {
	const cache = new Map();

	get_value = async (item_id) => {
		const type = items[item_id]?.market_type;
		const hit  = cache.get(item_id);

		if (hit && Date.now() - hit.time < CACHE_TIMEOUT) return hit.value;

		let value = {};
		const url = type == BAZAAR  ? `${COFL_API}/bazaar/${item_id}/snapshot`
		          : type == AUCTION ? `${COFL_API}/auctions/tag/${item_id}/active/bin` : null;

		if (url) {
			const res = await fetch(url);
			if (res.ok) {
				const data = await res.json();
				value = type == BAZAAR ? { bz_sell: data.sellPrice, bz_buy: data.buyPrice } 
				                       : { ah_lb: data[0]?.startingBid };
			}
		}

		cache.set(item_id, { value, time: Date.now() });
		return value;
	};
}

/**
 * calculates the value after tax, given options.
 * @param {number} value - the value of the item.
 * @param {number} type  - `BAZAAR` or `AUCTION`.
 * @param {number} bazaar_flipper_level - level of the bazaar flipper perk
 * @param {boolean} [derpy = 0] - use derpy tax rate or not.
 * @type {(value: number, type : number, bazaar_flipper_level : number, derpy : boolean) => number}
 */
export let tax; {
	const tax_table = [1, 4];
	tax = (value, type, bazaar_flipper_level = 2, derpy = 0) => {
		const tax_rate = tax_table[+derpy];

		if (type == BAZAAR) return value * (1 - (0.0125 - 0.00125 * bazaar_flipper_level) * tax_rate);

		const original_value = value;

		value *= original_value > 1e8 ? 0.975 :
		         original_value > 1e7 ? 0.98  : 0.99;

		return original_value <= 1e6 ? value : Math.max(value - original_value * (0.01 * tax_rate), 1e6);
	};
}