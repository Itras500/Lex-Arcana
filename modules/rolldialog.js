import { RegularDiceRoll } from "./rolls.js";
import { confirmDialog } from "./confirm.js";
import { DIFFICULTIES } from "./config.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const DICE = [3, 4, 5, 6, 8, 10, 12, 20];

/**
 * Base class of the dialogs in which a pool of points is spent on up to three dice.
 * The state of the dialog lives in `this.data`.
 */
export class PoolRollDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(data, options = {}) {
    super(options);
    this.data = { current: 0, ndice: 0, ...Object.fromEntries(DICE.map((d) => [`d${d}`, 0])), ...data };
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    id: "custos-roll-dialog",
    classes: ["custos-roll-dialog", "themed", "theme-light"],
    position: { width: 580, height: "auto" },
    actions: {
      changeDice: PoolRollDialog.#onChangeDice,
      rollDice: PoolRollDialog.#onRollDice
    }
  };

  /** Close a dialog which is still open and show a new one. */
  static async open(data) {
    await foundry.applications.instances.get("custos-roll-dialog")?.close({ animate: false });
    return new this(data).render({ force: true });
  }

  /** @override */
  get title() {
    return this.data.rollTitle ?? "";
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    return Object.assign(context, this.data);
  }

  /** Read inputs of the form into the state of the dialog. */
  _readForm() {}

  /** Perform the roll with a copy of the state of the dialog. */
  async _roll(_diceData) {
    throw new Error("A subclass of PoolRollDialog must implement _roll");
  }

  static async #onChangeDice(_event, target) {
    this._readForm();
    const { sides, direction } = target.dataset;
    const key = `d${sides}`;
    // Cycle through 0 to 3 dice
    this.data[key] = (this.data[key] + (direction === "up" ? 1 : 3)) % 4;
    this.data.current = DICE.reduce((total, d) => total + (this.data[`d${d}`] * d), 0);
    this.data.ndice = DICE.reduce((total, d) => total + this.data[`d${d}`], 0);
    await this.render();
  }

  static async #onRollDice() {
    this._readForm();
    const { ndice, current, total } = this.data;
    if (ndice === 0) return ui.notifications.warn("CUSTOS.ui.nodice", { localize: true });
    if (ndice > 3) return ui.notifications.warn("CUSTOS.ui.manydice", { localize: true });
    if (current > total) return ui.notifications.warn("CUSTOS.ui.manypoints", { localize: true });
    const diceData = { ...this.data };
    if (current < total) {
      if (!(await confirmDialog("CUSTOS.ui.fewpointsTitle", "CUSTOS.ui.fewpoints"))) return;
      diceData.total = current;
    }
    this.close();
    await this._roll(diceData);
  }
}

export default class RegularRollDialog extends PoolRollDialog {
  /** @override */
  static PARTS = {
    dialog: { template: "systems/custos/templates/dialogs/regularRoll.html" }
  };

  /** @override */
  async _prepareContext(options) {
    return Object.assign(await super._prepareContext(options), { difficultyCustos: DIFFICULTIES });
  }

  /** @override */
  _readForm() {
    if (!this.data.fixed_dif) this.data.dif = Number(this.element.querySelector("[name=difficulty]").value);
  }

  /** @override */
  async _roll(diceData) {
    await RegularDiceRoll({ ...diceData, difficulty: diceData.dif });
  }
}
