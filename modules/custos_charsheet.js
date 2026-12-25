import RegularRollDialog from "./rolldialog.js";
import CustosBaseActorSheet from "./custos_actorsheet.js";
import { CombatSingleRoll } from "./combat.js";
import { confirmDialog } from "./confirm.js";
import { AGES, OFFICES, OFFICE_PERITIAE, PERITIAE, PROVINCES, RANKS, STANDARD_VALUES } from "./config.js";

export default class CUSTOS_CHAR_SHEET extends CustosBaseActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    position: { width: 750, height: 800 },
    actions: {
      writeDown: CUSTOS_CHAR_SHEET.#onWriteDown,
      lockCreatio: CUSTOS_CHAR_SHEET.#onLockCreatio,
      standardValues: CUSTOS_CHAR_SHEET.#onStandardValues,
      virtuteRoll: CUSTOS_CHAR_SHEET.#onVirtuteRoll,
      toggleStatus: CUSTOS_CHAR_SHEET.#onToggleStatus,
      regularRoll: CUSTOS_CHAR_SHEET.#onRegularRoll,
      ritualRoll: CUSTOS_CHAR_SHEET.#onRitualRoll,
      summoningRoll: CUSTOS_CHAR_SHEET.#onSummoningRoll,
      weaponRoll: CUSTOS_CHAR_SHEET.#onWeaponRoll
    }
  };

  /** @override */
  static PARTS = {
    sheet: { template: "systems/custos/templates/actors/custos/custos.html", scrollable: [".sheet-body"] }
  };

  /** @override */
  static TABS = {
    primary: {
      initial: "virtutes-tab",
      tabs: [{ id: "virtutes-tab" }, { id: "inventory-tab" }, { id: "magic-tab" }, { id: "creatio-tab" },
        { id: "curriculum-tab" }, { id: "notes-tab" }]
    }
  };

  /** @override */
  static ITEM_LISTS = {
    ...super.ITEM_LISTS,
    provintia: "Provintia",
    talent: "Talent",
    ritual: "Rituals",
    summoning: "Summonings"
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.settings = { enableCreatio: game.settings.get("custos", "enableCreatio") };
    context.ageCustos = AGES;
    context.officeCustos = OFFICES;
    context.rankCustos = RANKS;
    context.provinces = this.#getProvinceChoices();
    context.creatioWarnings = this.#getCreatioWarnings();
    return context;
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    this.element.querySelector(".province-select")?.addEventListener("change", (event) => {
      event.stopPropagation(); // Not a field of the actor, so the form must not be submitted
      this.#onSelectProvince(event.currentTarget.value);
    });
  }

  /** @override */
  _isItemLocked(item) {
    return (item.type === "provintia") && this.actor.system.creatio.locked;
  }

  /**
   * Limit a dice pool to the remaining life of a fatigued Custos.
   * @param {number} total
   * @returns {{fatigued: boolean, total: number}}
   */
  #applyFatigue(total) {
    const { resources, status } = this.actor.system;
    if (!status.fatigued) return { fatigued: false, total };
    return { fatigued: true, total: Math.max(Math.min(total, resources.life.max - resources.life.value), 3) };
  }

  /** Get the modifier of a specialty by name, or 0 if the Custos does not have it. */
  #getSpecialty(peritia, name) {
    if (!name) return 0;
    return this.actor.system.peritiae[peritia].specialties.findLast((s) => s.name === name)?.modifier ?? 0;
  }

  /**
   * Pay the pietas cost of a ritual or summoning.
   * @returns {Promise<boolean>} Was there enough pietas left?
   */
  async #spendPietas(name, cost, message) {
    const { value, max } = this.actor.system.resources.pietas;
    if ((value + cost) > max) {
      ui.notifications.warn("CUSTOS.ui.nopietas", { localize: true });
      return false;
    }
    await this.actor.update({ "system.resources.pietas.value": value + cost });
    const text = `${this.actor.name} ${game.i18n.localize(message)}${name} (${cost})`;
    await ChatMessage.create({
      content: `<div class="spent-pietas-message"><h3>${text}</h3></div>`,
      speaker: ChatMessage.getSpeaker()
    });
    return true;
  }

  /* -------------------------------------------- */
  /*  Creatio                                     */
  /* -------------------------------------------- */

  /** All provinces which can be selected: the ones of the rules and custom ones from the Items directory. */
  #getProvinceChoices() {
    const names = new Set(Object.keys(PROVINCES));
    for (const item of game.items) if ((item.type === "provintia") && item.visible) names.add(item.name);
    const current = this.actor.items.find((i) => i.type === "provintia")?.name;
    if (current) names.add(current);
    return Object.fromEntries([...names].map((name) => [name, name]));
  }

  /** Create, replace or delete the provintia of the Custos. An item from the directory wins over the rules. */
  async #onSelectProvince(name) {
    if (!this.isEditable || this.actor.system.creatio.locked) return;
    const current = this.actor.items.find((i) => i.type === "provintia");
    if (!name) return current?.delete();
    if (name === current?.name) return;
    const item = game.items.find((i) => (i.type === "provintia") && i.visible && (i.name === name));
    const system = item ? item.system.toObject() : { ...PROVINCES[name], languages: "", description: "" };
    if (current) await current.update({ name, system });
    else await this.actor.createEmbeddedDocuments("Item", [{ name, type: "provintia", system }]);
  }

  static async #onWriteDown() {
    if (!this.isEditable) return;
    if (this.actor.system.creatio.locked) return ui.notifications.warn("CUSTOS.ui.locked", { localize: true });
    if (!(await confirmDialog("CUSTOS.ui.writedownTitle", "CUSTOS.ui.writedownText"))) return;
    const { age, peritiae, provintia } = this.actor.system.creatio;
    const update = { "system.province": provintia.name, "system.languages": provintia.languages };
    for (const key of Object.keys(this.actor.system.virtutes)) {
      update[`system.virtutes.${key}.value`] = age[key].value;
    }
    for (const [key, value] of Object.entries(peritiae)) update[`system.peritiae.${key}.value`] = value;
    update["system.age"] = { iuvenis: 16, adultus: 31, maturus: 46 }[age.value] ?? 0;
    await this.actor.update(update);
  }

  static async #onLockCreatio() {
    if (!this.isEditable) return;
    const { creatio } = this.actor.system;
    if (creatio.locked) return this.actor.update({ "system.creatio.locked": false });
    // Store the derived values, because they are no longer calculated while locked
    await this.actor.update({ "system.creatio": { ...foundry.utils.deepClone(creatio), locked: true } });
  }

  static async #onVirtuteRoll() {
    if (!this.isEditable) return;
    if (this.actor.system.creatio.locked) return ui.notifications.warn("CUSTOS.ui.locked", { localize: true });
    const roll = await new Roll("12d6").evaluate();
    const results = roll.dice[0].results.map((r) => r.result);
    await this.#startCreatio(Array.from({ length: 6 }, (_, i) => results[2 * i] + results[(2 * i) + 1]));
  }

  static async #onStandardValues() {
    if (!this.isEditable) return;
    if (this.actor.system.creatio.locked) return ui.notifications.warn("CUSTOS.ui.locked", { localize: true });
    await this.#startCreatio(STANDARD_VALUES);
  }

  /** Store six base values and clear everything that was distributed before. */
  async #startCreatio(values) {
    const { virtutes, half_values } = this.actor.system.creatio;
    const zero = (object) => Object.fromEntries(Object.keys(object).map((k) => [k, 0]));
    await this.actor.update({
      "system.creatio.values": Object.fromEntries(values.map((v, i) => [`val${i + 1}`, v])),
      "system.creatio.virtutes": zero(virtutes),
      "system.creatio.half_values": zero(half_values)
    });
  }

  /**
   * Compare an unlocked creatio with the rules of character creation. These are hints and never block anything.
   * @returns {string[]}
   */
  #getCreatioWarnings() {
    const { creatio, curriculum, office, virtutes: labels } = this.actor.system;
    const base = Object.values(creatio.values);
    if (creatio.locked || base.every((v) => v === 0)) return [];
    const warnings = [];
    const warn = (key, data) => warnings.push(game.i18n.format(`CUSTOS.creatio.${key}`, data));

    const sorted = (list) => [...list].sort((a, b) => a - b).join();
    if (sorted(base) !== sorted(Object.values(creatio.virtutes))) warn("values");
    for (const [key, value] of Object.entries(creatio.virtutes)) {
      const spent = Object.entries(creatio.half_values)
        .reduce((total, [k, v]) => (k.startsWith(`${key}_`) ? total + v : total), 0);
      if (spent !== value) warn("split", { name: labels[key].label, spent, value });
    }
    for (const [key, value] of Object.entries(creatio.peritiae)) {
      if ((value < 3) || (value > 18)) warn("range", { name: PERITIAE[key], value });
    }
    const main = OFFICE_PERITIAE[office];
    if (main ? creatio.peritiae[main] < 15 : Object.values(creatio.peritiae).every((v) => v < 15)) {
      warn(main ? "office" : "minimum", { name: PERITIAE[main] });
    }

    const { experience, ...categories } = curriculum;
    const multipliers = Object.values(categories).map((c) => c.multiplier);
    const total = multipliers.reduce((sum, m) => sum + m, 0);
    if (total !== 24) warn("multiplierTotal", { total });
    if (multipliers.some((m) => (m < 2) || (m > 10))) warn("multiplierRange");
    if (main && (curriculum[main].multiplier < Math.max(...multipliers))) {
      warn("multiplierOffice", { name: PERITIAE[main] });
    }
    return warnings;
  }

  /* -------------------------------------------- */
  /*  Status and rolls                            */
  /* -------------------------------------------- */

  static async #onToggleStatus(_event, target) {
    if (!this.isEditable) return;
    const { status, current } = target.dataset;
    await this.actor.update({ [`system.status.${status}`]: current === "false" });
  }

  static #onRegularRoll(_event, target) {
    const { name, pvalue, svalue } = target.dataset;
    RegularRollDialog.open({
      ...this.#applyFatigue(Number(pvalue) + Number(svalue)),
      actor_id: this.actor.id,
      rollTitle: name,
      fixed_dif: false,
      dif: 3
    });
  }

  static async #onRitualRoll(_event, target) {
    if (!this.isEditable) return;
    const { name, cost, speciality, difficulty } = target.dataset;
    if (!(await this.#spendPietas(name, Number(cost), "CUSTOS.chat.spentPietasRitual"))) return;
    const total = this.actor.system.peritiae.magia.value + this.#getSpecialty("magia", speciality);
    RegularRollDialog.open({
      ...this.#applyFatigue(total),
      actor_id: this.actor.id,
      rollTitle: name,
      fixed_dif: true,
      dif: Number(difficulty)
    });
  }

  static async #onSummoningRoll(_event, target) {
    if (!this.isEditable) return;
    const { id, name, cost, virtus } = target.dataset;
    const summoning = this.actor.items.get(id);
    if (summoning.system.used) return ui.notifications.warn("CUSTOS.ui.summoning_used", { localize: true });
    if (virtus === "none") return;
    if (!(await this.#spendPietas(name, Number(cost), "CUSTOS.chat.spentPietasSummoning"))) return;
    RegularRollDialog.open({
      ...this.#applyFatigue(this.actor.system.virtutes[virtus].value),
      actor_id: this.actor.id,
      rollTitle: name,
      fixed_dif: false,
      dif: 3
    });
    await summoning.update({ "system.used": true });
  }

  static async #onWeaponRoll(_event, target) {
    const item = this.actor.items.get(target.dataset.item_id);
    if (["dropped", "inbag"].includes(item.system.equipped)) {
      return ui.notifications.warn("CUSTOS.ui.noequipped", { localize: true });
    }
    const targetActor = game.user.targets.first()?.actor;
    if (targetActor) return CombatSingleRoll(this.actor, item, targetActor);
    if (!(await confirmDialog("CUSTOS.ui.notargetTitle", "CUSTOS.ui.notarget"))) return;
    const { peritia, speciality, difficulty } = item.system;
    const { value, label } = this.actor.system.peritiae[peritia];
    RegularRollDialog.open({
      ...this.#applyFatigue(value + this.#getSpecialty(peritia, speciality)),
      actor_id: this.actor.id,
      rollTitle: label,
      fixed_dif: true,
      dif: difficulty
    });
  }
}
