/** Preload the partials, so that they are registered before the first sheet is rendered. */
export const preloadHandlebarsTemplates = async function () {
  const root = "systems/custos/templates";
  return foundry.applications.handlebars.loadTemplates([
    `${root}/actors/custos/parts/virtutes.html`,
    `${root}/actors/custos/parts/creatio.html`,
    `${root}/actors/custos/parts/curriculum.html`,
    `${root}/actors/custos/parts/inventory.html`,
    `${root}/actors/custos/parts/magic.html`,
    `${root}/actors/npc/parts/virtutes.html`,
    `${root}/actors/npc/parts/inventory.html`,
    `${root}/actors/npc/parts/special.html`,
    `${root}/actors/beast/parts/virtutes.html`,
    `${root}/actors/beast/parts/inventory.html`,
    `${root}/actors/beast/parts/special.html`,
    `${root}/actors/beast/parts/knowledge.html`
  ]);
};
