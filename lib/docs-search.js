const DEMO = {
  title: "Live demo",
  description: "A public Google Sheet you can edit and query from the browser, with no sign-in.",
  href: "/demo",
  headings: [],
  searchable: "try it example playground sample team directory",
};

const SYNONYMS = {
  login: "authentication",
  signin: "authentication",
  signout: "logout",
  remove: "delete",
  add: "insert",
  save: "insert",
  edit: "update",
  change: "update",
  graph: "chart",
  password: "encryption",
  ai: "agent",
};

function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/\b(log|sign)[\s-]+(in|out)\b/g, "$1$2")
    .replace(/[^a-z0-9$]+/g, " ")
    .trim();
}

function stem(word) {
  return word.length > 3 ? word.replace(/s$/, "") : word;
}

function toEntry(item) {
  const headings = item.headings.map((h) => ({ id: h.id, text: normalize(h.text) }));
  const fields = [
    [normalize(item.title), 8],
    [headings.map((h) => h.text).join(" "), 5],
    [normalize(item.description), 4],
    [normalize(item.searchable), 1],
  ];
  return { item, headings, fields, words: new Set(fields.flatMap(([text]) => text.split(" "))) };
}

export function buildIndex(docs) {
  return [...docs.map((doc) => ({ ...doc, href: `/docs/${doc.slug}` })), DEMO].map(toEntry);
}

function has(text, word) {
  return ` ${text}`.includes(` ${word}`) || (word.length > 4 && text.includes(word));
}

function oneTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [x, y] = [a.slice(i), b.slice(i)];
  return (
    x.slice(1) === y.slice(1) ||
    x.slice(1) === y ||
    x === y.slice(1) ||
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  );
}

function score(entry, words) {
  const phrase = words.join(" ");
  let total = 0;
  for (const word of words) {
    const alias = SYNONYMS[word];
    const best = Math.max(
      ...entry.fields.map(([text, weight]) =>
        has(text, word) ? weight : alias && has(text, alias) ? weight * 0.75 : 0,
      ),
    );
    if (!best) return 0;
    total += best;
  }
  if (words.length > 1) {
    for (const [text, weight] of entry.fields) {
      if (text.includes(phrase) || text.includes(words.join(""))) total += weight * 2;
    }
  }
  return total;
}

function rank(index, words, query) {
  return index
    .map((entry) => {
      let hit = entry.headings.find((h) => words.every((word) => has(h.text, word)));
      let matches = 0;
      for (const heading of entry.item.headings) {
        const count = heading.examples?.[query] ?? 0;
        if (count > matches) {
          hit = heading;
          matches = count;
        }
      }
      return { item: entry.item, hit, matches, score: score(entry, words) };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.matches - a.matches || b.score - a.score)
    .map(({ item, hit }) => ({ item, href: hit ? `${item.href}#${hit.id}` : item.href }));
}

export function searchDocs(index, query) {
  const words = normalize(query).split(" ").filter(Boolean).map(stem);
  if (!words.length) return index.map(({ item }) => ({ item, href: item.href }));
  const results = rank(index, words, String(query).trim().toLowerCase().replace(/\(\)$/, ""));
  if (results.length) return results;

  const known = [...new Set(index.flatMap((entry) => [...entry.words]))];
  const corrected = words.map((word) => {
    if (word.length < 4 || known.some((other) => other.startsWith(word))) return word;
    return known.find((other) => oneTypo(word, stem(other))) ?? word;
  });
  return rank(index, corrected);
}
