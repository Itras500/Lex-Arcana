const ICONS = "systems/custos/style/icons";

const ACTOR_ICONS = {
  Custos: `${ICONS}/centurion-helmet.svg`,
  npc: `${ICONS}/roman-toga.svg`,
  beast: `${ICONS}/hydra.svg`
};

const ITEM_ICONS = {
  provintia: `${ICONS}/italia.svg`,
  weapon: `${ICONS}/gladius.svg`,
  armor: `${ICONS}/lamellar.svg`,
  shield: `${ICONS}/roman-shield.svg`,
  object: `${ICONS}/swap-bag.svg`,
  talent: `${ICONS}/eagle-emblem.svg`,
  ritual: `${ICONS}/brasero.svg`,
  summoning: `${ICONS}/capitol.svg`,
  special: `${ICONS}/discobolus.svg`,
  magic: `${ICONS}/medusa-head.svg`
};

export class CustosActor extends foundry.documents.Actor {
  /** @override */
  static getDefaultArtwork(actorData = {}) {
    const img = ACTOR_ICONS[actorData.type];
    return img ? { img, texture: { src: img } } : super.getDefaultArtwork(actorData);
  }
}

export class CustosItem extends foundry.documents.Item {
  /** @override */
  static getDefaultArtwork(itemData = {}) {
    const img = ITEM_ICONS[itemData.type];
    return img ? { img } : super.getDefaultArtwork(itemData);
  }

  /**
   * A Custos can only have one provintia and one talent.
   * @override
   */
  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    const message = { provintia: "CUSTOS.ui.cantAddMore", talent: "CUSTOS.ui.cantAddMoreTalents" }[this.type];
    if (message && (this.actor?.type === "Custos") && this.actor.items.some((i) => i.type === this.type)) {
      ui.notifications.warn(message, { localize: true });
      return false;
    }
  }
  /**
   * Reset the stored creatio values if the provintia of an unlocked Custos is deleted.
   * @override
   */
  _onDelete(options, userId) {
    super._onDelete(options, userId);
    const actor = this.actor;
    if ((userId !== game.user.id) || (this.type !== "provintia") || (actor?.type !== "Custos")) return;
    if (actor.system.creatio.locked) return;
    actor.update({ "system.creatio.provintia": {
      name: "", bello: 0, corpore: 0, magia: 0, natura: 0, scientia: 0, societate: 0
    } });
  }
}
