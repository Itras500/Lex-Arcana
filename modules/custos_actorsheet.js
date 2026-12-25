import DamageRollDialogSingle from "./damageRollDialogSingle.js";
import { confirmDialog } from "./confirm.js";
import { EQUIP_CYCLES } from "./config.js";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

/** Shared behaviour of the Custos, NPC and beast sheets. */
export default class CustosBaseActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["custos", "actor", "themed", "theme-light"],
    position: { width: 650, height: 600 },
    window: { resizable: true },
    form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      itemEdit: CustosBaseActorSheet.#onItemEdit,
      itemShow: CustosBaseActorSheet.#onItemShow,
      itemDelete: CustosBaseActorSheet.#onItemDelete,
      weaponEquip: CustosBaseActorSheet.#onEquip,
      armorEquip: CustosBaseActorSheet.#onEquip,
      objectEquip: CustosBaseActorSheet.#onEquip,
      addSpecialty: CustosBaseActorSheet.#onAddSpecialty,
      deleteSpecialty: CustosBaseActorSheet.#onDeleteSpecialty,
      resourceChange: CustosBaseActorSheet.#onResourceChange,
      damageRoll: CustosBaseActorSheet.#onDamageRoll
    }
  };

  /** Item types and the context property under which the templates expect them. */
  static ITEM_LISTS = {
    weapon: "Weapons",
    armor: "Armors",
    shield: "Shields",
    object: "Objects"
  };

  /** HTML fields which are displayed by this sheet, relative to the system data. */
  static HTML_FIELDS = ["notes"];

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.actor = this.actor;
    context.owner = this.actor.isOwner;
    context.isGM = game.user.isGM;
    context.tabs = this._prepareTabs("primary");

    for (const list of Object.values(this.constructor.ITEM_LISTS)) context[list] = [];
    for (const item of this.actor.items.contents.sort((a, b) => a.sort - b.sort)) {
      const list = this.constructor.ITEM_LISTS[item.type];
      if (list) context[list].push(item);
    }

    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    context.enriched = {};
    for (const path of this.constructor.HTML_FIELDS) {
      const value = foundry.utils.getProperty(this.actor.system, path);
      const html = await TextEditor.enrichHTML(value, { secrets: this.actor.isOwner, relativeTo: this.actor });
      foundry.utils.setProperty(context.enriched, path, html);
    }
    return context;
  }

  /**
   * Form inputs of the specialties are named by index. An update replaces an array as a whole, so the submitted
   * values have to be merged into the existing entries.
   * @override
   */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    for (const [key, peritia] of Object.entries(data.system?.peritiae ?? {})) {
      if (!peritia.specialties) continue;
      const current = this.actor.system._source.peritiae[key].specialties;
      peritia.specialties = current.map((s, i) => ({ ...s, ...peritia.specialties[i] }));
    }
    return data;
  }

  /** Post a card with an image, a title and a description to the chat. */
  async _showInChat(itemName, itemImage, itemType, itemDescription) {
    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/custos/templates/chat/itemShow.html",
      { itemName, itemImage, itemType, itemDescription }
    );
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker(), content });
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  /** Can the item be edited or deleted at the moment? */
  _isItemLocked(_item) {
    return false;
  }

  static #onItemEdit(_event, target) {
    const item = this.actor.items.get(target.dataset.id);
    if (this._isItemLocked(item)) return ui.notifications.warn("CUSTOS.ui.locked", { localize: true });
    item.sheet.render({ force: true });
  }

  static async #onItemShow(_event, target) {
    const item = this.actor.items.get(target.dataset.id);
    await this._showInChat(item.name, item.img, game.i18n.localize(`TYPES.Item.${item.type}`), item.system.description);
  }

  static async #onItemDelete(_event, target) {
    if (!this.isEditable) return;
    const item = this.actor.items.get(target.dataset.id);
    if (this._isItemLocked(item)) return ui.notifications.warn("CUSTOS.ui.locked", { localize: true });
    if (!(await confirmDialog("CUSTOS.ui.deleteTitle", "CUSTOS.ui.deleteText"))) return;
    await item.delete();
  }

  static async #onEquip(_event, target) {
    if (!this.isEditable) return;
    const item = this.actor.items.get(target.dataset.id);
    const cycle = EQUIP_CYCLES[item.type === "shield" ? "armor" : item.type];
    const equipped = cycle[(cycle.indexOf(item.system.equipped) + 1) % cycle.length];
    await item.update({ "system.equipped": equipped });
  }

  static async #onAddSpecialty(_event, target) {
    if (!this.isEditable) return;
    const path = `system.peritiae.${target.dataset.peritiaid}.specialties`;
    const current = foundry.utils.getProperty(this.actor.toObject(), path);
    const name = game.i18n.localize("CUSTOS.ui.name") + current.length;
    await this.actor.update({ [path]: [...current, { name, modifier: 0 }] });
  }

  static async #onDeleteSpecialty(_event, target) {
    if (!this.isEditable) return;
    const { peritiaid, specialityid } = target.dataset;
    if (!(await confirmDialog("CUSTOS.ui.deleteTitle", "CUSTOS.ui.deleteText"))) return;
    const path = `system.peritiae.${peritiaid}.specialties`;
    const current = foundry.utils.getProperty(this.actor.toObject(), path);
    await this.actor.update({ [path]: current.filter((_s, i) => i !== Number(specialityid)) });
  }

  static async #onResourceChange(_event, target) {
    if (!this.isEditable) return;
    const { resource, number } = target.dataset;
    const current = this.actor.system.resources[resource].value;
    // Clicking the first box toggles between 0 and 1
    const value = Number(number) === 0 ? Number(current === 0) : Number(number) + 1;
    await this.actor.update({ [`system.resources.${resource}.value`]: value });
  }

  static async #onDamageRoll(_event, target) {
    const item = this.actor.items.get(target.dataset.item_id);
    if (["dropped", "inbag"].includes(item.system.equipped)) {
      return ui.notifications.warn("CUSTOS.ui.noequipped", { localize: true });
    }
    const targetActor = game.user.targets.first()?.actor;
    if (!targetActor && !(await confirmDialog("CUSTOS.ui.notargetTitle", "CUSTOS.ui.notarget"))) return;
    const armor = targetActor?.items.find((i) => (i.type === "armor") && (i.system.equipped === "worn"));
    DamageRollDialogSingle.open({
      actor_id: this.actor.id,
      player: this.actor.type === "Custos",
      rollTitle: game.i18n.localize("CUSTOS.chat.damageroll"),
      total: item.system.damage,
      armor: armor?.system.protection ?? 0,
      fatigued: false,
      pjName: this.actor.name,
      pjImage: this.actor.img,
      multiplier: 1,
      fixed_multiplier: false,
      weapondamage: item.system.damage
    });
  }
}
