import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isSafeUrl, renderMarkdown } from "./markdown.ts";

/** The only tags marked's renderer writes; anything else came from the author. */
const MARKED_TAGS =
  /^<\/?(?:h[1-6]|p|a|strong|em|del|code|pre|ul|ol|li|blockquote|hr|br|img|input|table|thead|tbody|tr|th|td)(?=[\s>])/;

describe("renderMarkdown", () => {
  it("renders the formatting the editors advertise", () => {
    assert.equal(
      renderMarkdown("**Yes**, see [yoga](/yoga)."),
      '<p><strong>Yes</strong>, see <a href="/yoga">yoga</a>.</p>\n',
    );
    assert.match(renderMarkdown("- one\n- two"), /<ul>\s*<li>one<\/li>/);
  });

  it("demotes headings and drops a repeated title", () => {
    const html = renderMarkdown("# My Post!\n\n# Part one", { headingOffset: 1, dropTitle: "my post" });
    assert.equal(html, "<h2>Part one</h2>\n");
  });

  it("shows raw HTML as text instead of emitting it", () => {
    for (const source of [
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      "hi <b onclick=alert(1)>there</b>",
      "<div>\n\n<iframe src='https://evil.example'></iframe>\n\n</div>",
      // marked stops escaping text inside these once it has seen the open tag.
      "<kbd><img src=x onerror=alert(1) </kbd>",
      "a <pre><svg onload=alert(1) x",
      "<!-- --><svg/onload=alert(1)>",
      "[<img src=x onerror=alert(1)>](/ok)",
      "| a |\n|---|\n| <svg onload=alert(1)> |",
    ]) {
      const html = renderMarkdown(source);
      for (const [tag] of html.matchAll(/<[^>]*>?/g)) {
        assert.match(tag, MARKED_TAGS, `${source} → ${html}`);
        assert.doesNotMatch(tag, /\son\w+\s*=/i, `${source} → ${html}`);
      }
    }
  });

  it("drops script addresses but keeps the words", () => {
    for (const href of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "javascript&colon;alert(1)",
      "javascript&#58;alert(1)",
      "&#106;avascript:alert(1)",
      "&#x6A;avascript&#x3A;alert(1)",
      "java&Tab;script:alert(1)",
      "vbscript:x",
      "data:text/html,x",
    ]) {
      assert.equal(isSafeUrl(href), false, href);
      assert.equal(renderMarkdown(`[words](${href})`), "<p>words</p>\n", href);
      assert.equal(renderMarkdown(`![words](${href})`), "<p>words</p>\n", href);
    }
  });

  it("cannot be broken out of an attribute", () => {
    const html = renderMarkdown(`[a](</x" onclick="alert(1)> "t\\" onclick=\\"alert(1)")`);
    assert.doesNotMatch(html, /"\s+onclick=/);
  });
});

describe("isSafeUrl", () => {
  it("allows ordinary addresses", () => {
    for (const href of [
      "/yoga",
      "#top",
      "?a=1&b=2",
      "/a?t=10:30",
      "https://a.com/?a=1&b=2",
      "HTTP://a.com",
      "mailto:hello@example.com",
      "tel:+911234567890",
      "page.html",
      "",
    ]) {
      assert.equal(isSafeUrl(href), true, href);
    }
  });
});
