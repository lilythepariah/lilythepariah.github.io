const items = {};

fetch("/resources/skyblock/data/items.json")
.then(response => {
	if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
	return response.json();
})
.then(json => {
	for (const [id, [name, npc, market_type]] of Object.entries(json))
		items[id] = { name, npc, market_type };
});