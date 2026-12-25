/**
 * Ask a yes/no question. Closing the dialog counts as "no".
 * @param {string} title    Localization key of the title
 * @param {string} content  Localization key of the question
 * @returns {Promise<boolean>}
 */
export async function confirmDialog(title, content) {
  const answer = await foundry.applications.api.DialogV2.confirm({
    window: { title },
    content: `<p>${game.i18n.localize(content)}</p>`,
    yes: { default: false },
    no: { default: true },
    rejectClose: false
  });
  return answer === true;
}
