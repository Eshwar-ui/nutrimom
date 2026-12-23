import { Marked, type Token, type Tokens } from "marked";

/**
 * Renders admin-authored markdown to HTML that is safe to inject.
 *
 * There is deliberately no DOM-based sanitizer here. `isomorphic-dompurify`
 * needs jsdom on the server, and jsdom's dependencies `require()` ES modules —
 * a runtime that doesn't support that throws ERR_REQUIRE_ESM as soon as the
 * page module loads. The build machine did support it, so builds passed while
 * /journal/[slug] answered 500 and /yoga, /nutrition and /faq could never
 * refresh their cached copies.
 *
 * Instead, nothing unsafe is generated in the first place: raw HTML is never
 * tokenized (it comes out as escaped text), and links and images only keep
 * addresses that pass `isSafeUrl`. Every tag in the output is therefore one
 * marked's own renderer wrote.
 */

const SAFE_SCHEME = /^(?:https?|mailto|tel):/i;

/**
 * True for relative addresses and http(s), mailto and tel links.
 *
 * Only the part before the first `/`, `?` or `#` can hold a scheme. An `&`
 * there is refused as well: marked leaves character references in an href
 * alone, so the browser would decode `javascript&colon;…` into a live script.
 */
export function isSafeUrl(href: string): boolean {
  if (SAFE_SCHEME.test(href)) return true;
  const beforePath = href.split(/[/?#]/, 1)[0];
  return !/[:&]/.test(beforePath);
}

const md = new Marked({
  tokenizer: {
    // `undefined` means "no token here", so the `<` falls through to plain
    // text. (`false` would hand back to marked's own HTML handling.)
    html: () => undefined,
    tag: () => undefined,
  },
  renderer: {
    // `false` hands back to marked's own renderer.
    link({ href, tokens }) {
      return isSafeUrl(href) ? false : this.parser.parseInline(tokens);
    },
    image({ href, raw, text }) {
      return isSafeUrl(href) ? false : this.text({ type: "text", raw, text });
    },
  },
});

/** Compares heading text to a title ignoring case, punctuation and spacing. */
function sameText(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return norm(a) === norm(b) && norm(a).length > 0;
}

/** Plain text of a heading token, ignoring its inline markup. */
function headingText(token: Tokens.Heading): string {
  return (token.tokens ?? []).map((t) => ("raw" in t ? t.raw : "")).join("");
}

/** marked's Token union includes an open-ended Generic, so `type` alone doesn't narrow. */
function isHeading(token: Token): token is Tokens.Heading {
  return token.type === "heading" && "depth" in token;
}

/**
 * Pushes every heading down `offset` levels, in place. Walked by hand rather
 * than via marked's `walkTokens` option because that hook only runs for
 * `marked.parse()` — this renders from a pre-lexed token list so it can drop a
 * duplicated title first.
 */
function demoteHeadings(tokens: Token[], offset: number): void {
  for (const token of tokens) {
    if (isHeading(token)) {
      token.depth = Math.min(6, token.depth + offset);
    }
    const nested = token as { tokens?: Token[]; items?: Token[] };
    if (nested.tokens) demoteHeadings(nested.tokens, offset);
    if (nested.items) demoteHeadings(nested.items, offset);
  }
}

export function renderMarkdown(
  markdown: string,
  { headingOffset = 0, dropTitle }: { headingOffset?: number; dropTitle?: string } = {},
): string {
  const tokens = md.lexer(markdown);

  if (dropTitle) {
    const first = tokens.find((t) => t.type !== "space");
    if (first && isHeading(first) && sameText(headingText(first), dropTitle)) {
      tokens.splice(tokens.indexOf(first), 1);
    }
  }

  if (headingOffset > 0) demoteHeadings(tokens, headingOffset);

  return md.parser(tokens);
}
