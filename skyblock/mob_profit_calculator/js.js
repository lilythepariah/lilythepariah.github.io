import { get_value } from "../common/item_value.mjs";
import { items } from "../common/get_item.mjs";

const $ = (selector) => document.querySelector(selector);


$("#test").addEventListener("click", (event) => {
	get_value("DERELICT_ASHE").then((v) => console.log(v));
});