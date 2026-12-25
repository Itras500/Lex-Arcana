import CUSTOS_CHAR_SHEET from "./modules/custos_charsheet.js";
import CUSTOS_NPC_SHEET from "./modules/custos_npc.js";
import CUSTOS_BEAST_SHEET from "./modules/custos_beast.js";
import CUSTOS_ITEM_SHEET from "./modules/custos_itemsheet.js";
import { actorDataModels, itemDataModels } from "./modules/data.js";
import { CustosActor, CustosItem } from "./modules/documents.js";
import { preloadHandlebarsTemplates } from "./modules/preloadTemplates.js";
import custosChat from "./modules/chat.js";

class CustosGamePause extends foundry.applications.ui.GamePause {
  /** @override */
  async _renderHTML(context, _options) {
    const img = document.createElement("img");
    img.src = "systems/custos/style/images/pause.webp";
    if (context.spin) img.classList.add("fa-spin");
    const caption = document.createElement("figcaption");
    caption.innerText = context.text;
    return [img, caption];
  }
}

Hooks.once("init", function () {
  console.log("custos | Initializing Custos System");

  CONFIG.Actor.documentClass = CustosActor;
  CONFIG.Item.documentClass = CustosItem;
  Object.assign(CONFIG.Actor.dataModels, actorDataModels);
  Object.assign(CONFIG.Item.dataModels, itemDataModels);
  CONFIG.ui.pause = CustosGamePause;

  const { DocumentSheetConfig } = foundry.applications.apps;
  const { Actor, Item } = foundry.documents;
  DocumentSheetConfig.unregisterSheet(Actor, "core", foundry.appv1.sheets.ActorSheet);
  DocumentSheetConfig.registerSheet(Actor, "custos", CUSTOS_CHAR_SHEET, { makeDefault: true, types: ["Custos"] });
  DocumentSheetConfig.registerSheet(Actor, "custos", CUSTOS_NPC_SHEET, { makeDefault: true, types: ["npc"] });
  DocumentSheetConfig.registerSheet(Actor, "custos", CUSTOS_BEAST_SHEET, { makeDefault: true, types: ["beast"] });
  DocumentSheetConfig.unregisterSheet(Item, "core", foundry.appv1.sheets.ItemSheet);
  DocumentSheetConfig.registerSheet(Item, "custos", CUSTOS_ITEM_SHEET, {
    makeDefault: true,
    types: Object.keys(itemDataModels)
  });

  // Slowing down pings
  for (const style of ["pulse", "alert", "arrow"]) CONFIG.Canvas.pings.styles[style].duration = 2000;

  game.settings.register("custos", "enablePietasonTie", {
    name: "CUSTOS.config.enablePietasonTieName",
    hint: "CUSTOS.config.enablePietasonTieHint",
    scope: "world",
    type: Boolean,
    default: false,
    config: true
  });

  game.settings.register("custos", "enableCreatio", {
    name: "CUSTOS.config.enableCreatioName",
    hint: "CUSTOS.config.enableCreatioHint",
    scope: "world",
    type: Boolean,
    default: true,
    config: true
  });

  game.settings.register("custos", "useFixedValues", {
    name: "CUSTOS.config.useFixedValuesName",
    hint: "CUSTOS.config.useFixedValuesHint",
    scope: "world",
    type: Boolean,
    default: true,
    config: true,
    requiresReload: true // Life and Pietas are derived from this setting
  });

  Handlebars.registerHelper("times", function (n, content) {
    let result = "";
    for (let i = 0; i < n; ++i) result += content.fn(i);
    return result;
  });

  preloadHandlebarsTemplates();
});

Hooks.on("renderChatMessageHTML", (message, html) => custosChat.chatListeners(message, html));
