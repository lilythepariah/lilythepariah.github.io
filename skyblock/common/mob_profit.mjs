let mob_data; {
	fetch("/resources/skyblock/data/mob_data.json")
	.then(response => {
		if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
		return response.json();
	}).then(json => mob_data = json);
}


// mob types:
export const MOB_SCAVENGER       = 0x1 << 0; // bit    0: set if scavenger works
export const MOB_COCOON          = 0x1 << 1; // bit    1: set if cocoonable
export const MOB_SLAYER_BOSS     = 0xf << 2; // bits 2-5: mask for slayer type; field value 1 -> rev, 2 -> tara, 3 -> sven, 4 -> voidgloom, 5 -> blaze, 6 -> vamp 0 -> not slayer boss/miniboss.
export const MOB_SLAYER_MINIBOSS = 0xf << 6; // bit    6: set if it is a slayer miniboss.


/*
 * `config` options:
 * - `midas_touch`: uint
 * - `scavenger_enchant`: uint
 * - `scavenger_accessory`: uint
 */
export const get_mob = (id) => {
	const mob = mob_data[id]; if (!mob) throw new Error("unknown mob");
	const instructions = [(config, loot) => { loot.midas_touch = config.midas_touch * 1; }];

	if (mob.type & MOB_SCAVENGER)
		instructions.push(
			(config, loot) => { loot.scavenger_enchant   = mob.level * (config.scavenger_enchant  * 0.3 ); },
			(config, loot) => { loot.scavenger_accessory = mob.level * (config.scavenger_accesory * 0.25); },
		);

	const miniboss_type = (mob.type & MOB_SLAYER_MINIBOSS);
	switch (miniboss_type >> 2)
	{

	}

	return (config) => {
		const loot = {
			coins : {
				base : mob.coins,
				midas_touch : config.midas_touch
			}
			// exp : something about exp here
		};

		instructions.forEach((fn) => fn(config, loot));

		return loot;
	}
}
