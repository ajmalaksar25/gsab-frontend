const HEADING = /^## \[?(\d+\.\d+\.\d+)\]? [—–-] (\d{4}-\d{2}-\d{2})[ \t]*$/gm;

/** Reads the released versions out of a CHANGELOG.md. */
export function parseChangelog(markdown, language) {
  const text = markdown.replace(/\r\n/g, "\n");
  const headings = [...text.matchAll(HEADING)];
  return headings.map((heading, i) => {
    const section = text.slice(heading.index + heading[0].length, headings[i + 1]?.index).trim();
    const start = section.search(/^(#|- )/m);
    const summary = (start < 0 ? section : section.slice(0, start)).trim();
    const changes = start < 0 ? "" : section.slice(start).trim();
    return {
      id: `${language.toLowerCase()}-${heading[1]}`,
      language,
      version: heading[1],
      date: heading[2],
      summary,
      changes,
      count: changes.match(/^- /gm)?.length ?? 0,
    };
  });
}

const SOURCES = [
  ["Python", "https://raw.githubusercontent.com/ajmalaksar25/gsab/master/CHANGELOG.md"],
  ["JavaScript", "https://raw.githubusercontent.com/ajmalaksar25/gsab-js/master/CHANGELOG.md"],
];

/** A failure throws: Next.js then keeps serving the last page that worked. */
export async function getReleases() {
  const lists = await Promise.all(
    SOURCES.map(async ([language, url]) => {
      const response = await fetch(url, { next: { revalidate: 3600 } });
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      const releases = parseChangelog(await response.text(), language);
      if (!releases.length) throw new Error(`No releases found in ${url}`);
      return releases;
    }),
  );
  return lists.flat().sort((a, b) => b.date.localeCompare(a.date));
}
