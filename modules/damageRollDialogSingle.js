import { SingleDamageRoll } from "./rolls.js";
import { PoolRollDialog } from "./rolldialog.js";

export default class DamageRollDialogSingle extends PoolRollDialog {
  /** @override */
  static PARTS = {
    dialog: { template: "systems/custos/templates/dialogs/DamageRollSingle.html" }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.difficultyCustos = { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6" };
    return context;
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    this.element.querySelector("select[name=multiplier]")?.addEventListener("change", () => {
      this._readForm();
      this.render();
    });
  }

  /** @override */
  _readForm() {
    if (this.data.fixed_multiplier) return;
    this.data.multiplier = Number(this.element.querySelector("[name=multiplier]").value);
    this.data.total = Number(this.data.weapondamage) * this.data.multiplier;
  }

  /** @override */
  async _roll(diceData) {
    await SingleDamageRoll(diceData);
  }
}
