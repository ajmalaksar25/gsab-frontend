function visit(node, fn) {
  fn(node);
  for (const child of node.children ?? []) visit(child, fn);
}

function textOf(node) {
  return node.value ?? (node.children ?? []).map(textOf).join("");
}

export default function rehypeHeadingAnchors() {
  return (tree) => {
    visit(tree, (node) => {
      if (node.type !== "element") return;
      if (node.tagName !== "h2" && node.tagName !== "h3") return;
      const id = node.properties?.id;
      if (!id) return;
      node.children.push({
        type: "element",
        tagName: "a",
        properties: {
          href: `#${id}`,
          className: ["heading-anchor"],
          ariaLabel: `Link to ${textOf(node)}`,
        },
        children: [{ type: "text", value: "#" }],
      });
    });
  };
}
