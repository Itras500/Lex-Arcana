import { RangedCombatRoll, SingleCombatRoll } from "./rolls.js";
import RegularRollDialog from "./rolldialog.js";

export default class CombatRollDialogSingle extends RegularRollDialog {
  /** @override */
  static DEFAULT_OPTIONS = {
    actions: {
      changeBonus: CombatRollDialogSingle.#onChangeBonus
    }
  };

  /** @override */
  static PARTS = {
    dialog: { template: "systems/custos/templates/dialogs/CombatRollSingle.html" }
  };

  /** @override */
  async _roll(diceData) {
    // Close combat has a fixed difficulty, which is the one of the weapon
    const roll = diceData.fixed_dif ? SingleCombatRoll : RangedCombatRoll;
    await roll({ ...diceData, difficulty: diceData.dif });
  }

  static async #onChangeBonus() {
    this.data.bonus = Number(this.element.querySelector("[name=bonus]").value);
    // A penalty does not reduce the pool, but adds a die to the roll of the target
    this.data.total = this.data.base + Math.max(this.data.bonus, 0);
    await this.render();
  }
}
