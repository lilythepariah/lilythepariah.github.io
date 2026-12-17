const CACHE_TIMEOUT = 1000 * 60 * 5;
const COFL_API = "https://sky.coflnet.com/api";

export const BAZAAR  = 1;
export const AUCTION = 2;


let ITEMS;

/**
 * @param {string} item - item id
 * @returns {Object} `{npc : number, market : number, value : [number, number?]}` `market` is `1` if bz, `2` if `ah`. `value[0]` = ah lowest bin / bz buy price, `value[1]` = bz sell price
 */
export let get_value; {

	let cached; {
		const cache = new Map();

		cached = async (key, fn) => {
			const now = Date.now();

			const hit = cache.get(key);
			if (hit && now - hit.time < CACHE_TIMEOUT) 
				return hit.value;

			const value = await fn();
			cache.set(key, { value, time: now }); // technically this isnt exactly *now* but its fine!!
			return value;
		}
	}




	get_value = async (item) => {
		// for ah: https://sky.coflnet.com/api/auctions/tag/{item_id}/active/bin
		// returns an array containing up to 10 lowest bins. 
		// each object looks like {..., startingBid : number, ...}
		// the first object is the lowest bin, then second lowest, etc.
		// we dont care about other stuff.
	
		// for bz: https://sky.coflnet.com/api/bazaar/{item_id}/snapshot
		// returns {..., buyPrice: number, ..., sellPrice: number, ...}
		// we also dont care about other stuff.

		{
			let cached_item = _cofl_cache[item];
			if (cached_item && (Date.now() - cached_item.entry_time) < CACHE_TIMEOUT)
				return cached_item.data;
		}

		// (ITEMS[item][ITEM_market]) -> BAZAAR or AUCTION depending. 
		// (ITEMS[item].npc = n)
	};
}

// we also need to add tax for this.
// bz: 1.25% - 0.125% * (bazaar flipper perk upgrade level)
// ah: (ignoring the part of the creation cost scaling with auction length, since thats variable and player set) 
// > 100m : 2.5% at creation
// >  10m : 2% at creation
// else   : 1% at creation
// additionally, the auction house charges 1% of the price at collection if the price is over 1m.
// however, `if (coins_to_be_collected < 1m) coins_to_be_collected = 1m`
/**
 * calculates the value after tax, given options.
 * @param {number} value - the value of the item.
 * @param {number} type  - `BAZAAR` or `AUCTION`.
 * @param {number} bazaar_flipper_level - level of the bazaar flipper perk
 * @param {boolean} [derpy = 0] - use derpy tax rate or not.
 * @returns {number}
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


fetch("/resources/skyblock/data/items.json")
.then(response => {
	if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
	return response.json();
})
.then(data => { 
	ITEMS = data;
	ITEM_market = ITEMS.indices.market_type;
	ITEM_npc    = ITEMS.indices.npc;
});