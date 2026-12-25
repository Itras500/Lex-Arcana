import { CHARACTERISTICS, OFFICES, PERITIAE, RANGES, VIRTUTES } from "./config.js";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

const ITEM_TYPES = ["provintia", "weapon", "armor", "shield", "object", "talent", "ritual", "summoning", "special",
  "magic"];

export default class CUSTOS_ITEM_SHEET extends HandlebarsApplicationMixin(ItemSheetV2) {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["custos", "item", "themed", "theme-light"],
    position: { width: 480, height: 560 },
    window: { resizable: true },
    form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      useToggle: CUSTOS_ITEM_SHEET.#onUseToggle
    }
  };

  /** One part per item type, of which only the matching one is rendered. */
  static PARTS = Object.fromEntries(ITEM_TYPES.map((type) => [type, {
    template: `systems/custos/templates/items/${type}.html`,
    scrollable: [""]
  }]));

  /** @override */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options);
    options.parts = [this.item.type];
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.item = this.item;
    context.owner = this.item.isOwner;
    context.officeItem = { none: "CUSTOS.ui.none", ...OFFICES };
    context.virtusItem = VIRTUTES;
    context.rangeItem = RANGES;
    context.peritiaItem = PERITIAE;
    context.characteristicItem = CHARACTERISTICS;
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    context.enriched = {
      description: await TextEditor.enrichHTML(this.item.system.description, {
        secrets: this.item.isOwner,
        relativeTo: this.item
      })
    };
    return context;
  }

  static async #onUseToggle() {
    if (!this.isEditable) return;
    await this.item.update({ "system.used": !this.item.system.used });
  }
}
