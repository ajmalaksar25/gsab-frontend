export function searchableText(markdown) {
  return markdown
    .replace(/```[a-z0-9_-]*\n/gi, " ")
    .replace(/```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*`~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
