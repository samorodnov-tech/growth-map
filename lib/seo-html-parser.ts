import { parse, type DefaultTreeAdapterTypes } from "parse5";
import type { AuditFinding } from "./seo-audit";

type Node = DefaultTreeAdapterTypes.Node;
type Element = DefaultTreeAdapterTypes.Element;

function elements(root: Node | undefined): Element[] {
  const matches: Element[] = [];
  const pending = root ? [root] : [];
  while (pending.length) {
    const node = pending.pop();
    if (!node) continue;
    if (
      "tagName" in node &&
      node.namespaceURI === "http://www.w3.org/1999/xhtml"
    )
      matches.push(node);
    if ("childNodes" in node) {
      for (let i = node.childNodes.length - 1; i >= 0; i--)
        pending.push(node.childNodes[i]);
    }
  }
  return matches;
}

const attribute = (node: Element | undefined, name: string) =>
  node?.attrs.find((attr) => attr.name === name)?.value;
const byTag = (nodes: Element[], name: string) =>
  nodes.filter((node) => node.tagName === name);

function textContent(root: Node) {
  const result: string[] = [];
  const pending = [root];
  while (pending.length) {
    const node = pending.pop();
    if (!node) continue;
    if ("value" in node && node.nodeName === "#text") result.push(node.value);
    if ("childNodes" in node) {
      for (let i = node.childNodes.length - 1; i >= 0; i--)
        pending.push(node.childNodes[i]);
    }
  }
  return result.join("").replace(/\s+/g, " ").trim();
}

function canonicalFinding(links: Element[]): AuditFinding {
  if (!links.length)
    return { check: "canonical", status: "review", reason: "missing" };
  const urls = links.map((link) => attribute(link, "href")?.trim() ?? "");
  if (links.length > 1)
    return {
      check: "canonical",
      status: "issue",
      reason: "multiple",
      evidence: urls,
    };

  const address = urls[0];
  if (address) {
    try {
      const url = new URL(address, "https://example.invalid/");
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        return {
          check: "canonical",
          status: "issue",
          reason: "invalid",
          evidence: urls,
        };
      }
      if (/^https?:\/\//i.test(address))
        return {
          check: "canonical",
          status: "pass",
          reason: "ok",
          evidence: urls,
        };
      if (!/^[a-z][a-z\d+.-]*:/i.test(address) && !address.startsWith("#")) {
        return {
          check: "canonical",
          status: "review",
          reason: "relative",
          evidence: urls,
        };
      }
    } catch {
      // An unparseable URL is reported below.
    }
  }
  return {
    check: "canonical",
    status: "issue",
    reason: "invalid",
    evidence: urls,
  };
}

export function auditHtml(source: string): AuditFinding[] {
  const doc = parse(source);
  const html = doc.childNodes.find(
    (node): node is Element => "tagName" in node && node.tagName === "html",
  );
  const head = elements(
    html?.childNodes.find((node) => node.nodeName === "head"),
  );
  const body = elements(
    html?.childNodes.find((node) => node.nodeName === "body"),
  );
  const metas = byTag(head, "meta");
  const metaName = (node: Element) =>
    attribute(node, "name")?.trim().toLowerCase();
  const titles = byTag(head, "title").map(textContent);
  const descriptions = metas
    .filter((node) => metaName(node) === "description")
    .map((node) => attribute(node, "content")?.trim() ?? "");
  const directives = metas
    .filter((node) =>
      ["robots", "googlebot", "bingbot", "googlebot-news"].includes(
        metaName(node) ?? "",
      ),
    )
    .flatMap((node) => {
      const content = attribute(node, "content")?.trim();
      return content
        ?.toLowerCase()
        .split(/[\s,]+/)
        .some((token) => token === "noindex" || token === "none")
        ? [`${metaName(node)}: ${content}`]
        : [];
    });
  const canonical = byTag(head, "link").filter((node) =>
    attribute(node, "rel")?.toLowerCase().split(/\s+/).includes("canonical"),
  );
  const headings = byTag(body, "h1").map(textContent);
  const images = byTag(body, "img");
  const missingAlt = images.filter(
    (node) => attribute(node, "alt") === undefined,
  );
  const lang = attribute(html, "lang")?.trim();
  const title = titles[0];

  return [
    directives.length
      ? {
          check: "robots",
          status: "issue",
          reason: "blocked",
          evidence: directives,
        }
      : { check: "robots", status: "pass", reason: "ok" },
    titles.length > 1
      ? {
          check: "title",
          status: "issue",
          reason: "multiple",
          evidence: titles,
        }
      : !title
        ? { check: "title", status: "issue", reason: "missing" }
        : !/[\p{L}\p{N}]/u.test(title)
          ? {
              check: "title",
              status: "review",
              reason: "invalid",
              evidence: titles,
            }
          : { check: "title", status: "pass", reason: "ok", evidence: titles },
    descriptions.length > 1
      ? {
          check: "description",
          status: "review",
          reason: "multiple",
          evidence: descriptions,
        }
      : descriptions[0]
        ? {
            check: "description",
            status: "pass",
            reason: "ok",
            evidence: descriptions,
          }
        : { check: "description", status: "review", reason: "missing" },
    canonicalFinding(canonical),
    headings.length > 1
      ? {
          check: "heading",
          status: "review",
          reason: "multiple",
          evidence: headings,
        }
      : headings[0]
        ? { check: "heading", status: "pass", reason: "ok", evidence: headings }
        : { check: "heading", status: "review", reason: "missing" },
    missingAlt.length
      ? {
          check: "images",
          status: "review",
          reason: "missing",
          count: missingAlt.length,
          evidence: missingAlt
            .flatMap((node) => attribute(node, "src") || [])
            .slice(0, 3),
        }
      : {
          check: "images",
          status: "pass",
          reason: images.length ? "ok" : "none",
          count: images.length || undefined,
        },
    lang
      ? { check: "language", status: "pass", reason: "ok", evidence: [lang] }
      : { check: "language", status: "review", reason: "missing" },
  ];
}
