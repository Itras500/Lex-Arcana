import CUSTOS_NPC_SHEET from "./custos_npc.js";

export default class CUSTOS_BEAST_SHEET extends CUSTOS_NPC_SHEET {
  /** @override */
  static DEFAULT_OPTIONS = {
    actions: {
      knowledgeShow: CUSTOS_BEAST_SHEET.#onKnowledgeShow
    }
  };

  /** @override */
  static PARTS = {
    sheet: { template: "systems/custos/templates/actors/beast/beast.html", scrollable: [".sheet-body"] }
  };

  /** @override */
  static TABS = {
    primary: {
      initial: "virtutes-tab",
      tabs: [{ id: "virtutes-tab" }, { id: "inventory-tab" }, { id: "special-tab" }, { id: "knowledge-tab" },
        { id: "notes-tab" }]
    }
  };

  /** @override */
  static ITEM_LISTS = { ...super.ITEM_LISTS, magic: "Magic" };

  /** @override */
  static HTML_FIELDS = ["notes", "knowledge.one", "knowledge.two", "knowledge.three"];

  static async #onKnowledgeShow(_event, target) {
    const { level } = target.dataset;
    const title = { one: "marginal", two: "regular", three: "extraordinary" }[level];
    await this._showInChat(this.actor.name, this.actor.img, game.i18n.localize(`CUSTOS.chat.${title}`),
      this.actor.system.knowledge[level]);
  }
}
