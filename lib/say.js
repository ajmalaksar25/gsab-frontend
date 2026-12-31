export function say(text) {
  const region = document.getElementById("say");
  region.textContent = "";
  setTimeout(() => {
    region.textContent = text;
  }, 60);
}
