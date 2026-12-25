import { RegularNPCDiceRoll } from "./rolls.js";
import CustosBaseActorSheet from "./custos_actorsheet.js";

export default class CUSTOS_NPC_SHEET extends CustosBaseActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    actions: {
      fateToggle: CUSTOS_NPC_SHEET.#onFateToggle,
      regularRoll: CUSTOS_NPC_SHEET.#onRegularRoll
    }
  };

  /** @override */
  static PARTS = {
    sheet: { template: "systems/custos/templates/actors/npc/npc.html", scrollable: [".sheet-body"] }
  };

  /** @override */
  static TABS = {
    primary: {
      initial: "virtutes-tab",
      tabs: [{ id: "virtutes-tab" }, { id: "inventory-tab" }, { id: "special-tab" }, { id: "notes-tab" }]
    }
  };

  /** @override */
  static ITEM_LISTS = { ...super.ITEM_LISTS, special: "Special" };

  static async #onFateToggle() {
    if (!this.isEditable) return;
    await this.actor.update({ "system.hasFate": !this.actor.system.hasFate });
  }

  static async #onRegularRoll(_event, target) {
    const { name, ndice, sides } = target.dataset;
    await RegularNPCDiceRoll({ actor_id: this.actor.id, rollTitle: name, ndice, sides });
  }
}
