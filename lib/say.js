/** Read a result out in screen readers, through the live region in the root layout. */
export function say(text) {
  const region = document.getElementById("say");
  region.textContent = "";
  setTimeout(() => {
    region.textContent = text;
  }, 60);
}
