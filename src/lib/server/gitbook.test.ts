import { describe, expect, it } from "vitest";
import { blocks, join, parsePage, parseSummary, relink, slugify } from "./gitbook";

describe("parseSummary", () => {
  it("reads groups and their pages in order", () => {
    const groups = parseSummary(
      [
        "# Table of contents",
        "",
        "## The Proposal",
        "",
        "***",
        "",
        "* [Introduction](README.md)",
        "* [The Food Web](the-food-web.md)",
        "",
        '## 12 SECTors <a href="#sectors" id="sectors"></a>',
        "",
        "* [Slicing the Pie](sectors/master.md)",
      ].join("\n"),
    );
    expect(groups).toEqual([
      {
        title: "The Proposal",
        pages: [
          { title: "Introduction", path: "README.md" },
          { title: "The Food Web", path: "the-food-web.md" },
        ],
      },
      { title: "12 SECTors", pages: [{ title: "Slicing the Pie", path: "sectors/master.md" }] },
    ]);
  });
});

describe("slugify", () => {
  it("makes an address from a title", () => {
    expect(slugify("Cultural Values & Worldviews")).toBe("cultural-values-and-worldviews");
    expect(slugify("The Food Web")).toBe("food-web");
    expect(slugify("Resource-Based Economy")).toBe("resource-based-economy");
  });
});

describe("parsePage", () => {
  it("takes the description and drops the title", () => {
    const page = parsePage("---\ndescription: Every source keeps a reserve.\n---\n\n# Water\n\nText.");
    expect(page).toEqual({ description: "Every source keeps a reserve.", body: "Text." });
  });
  it("joins a description folded over several lines", () => {
    const page = parsePage("---\ndescription: >-\n  One line\n  and another.\ncover: a.png\n---\n\n# T\n");
    expect(page).toEqual({ description: "One line and another.", body: "" });
  });
  it("treats a page with only a title as empty", () => {
    expect(parsePage("# Water Availability\n").body).toBe("");
  });
});

describe("blocks", () => {
  it("lifts out images that stand alone, in either of GitBook's forms", () => {
    const found = blocks(
      [
        "Before.&#x20;",
        "",
        '<figure><img src="../.gitbook/assets/figure-reserve.svg" alt="A pool"><figcaption><p>Kept in reserve.</p></figcaption></figure>',
        "",
        "![A wheel](<../.gitbook/assets/Wheel 2.png>)",
        "",
        "After, with ![an inline](a.png) image.",
      ].join("\n"),
    );
    expect(found).toEqual([
      { markdown: "Before." },
      { image: "../.gitbook/assets/figure-reserve.svg", alt: "A pool", caption: "Kept in reserve." },
      { image: "../.gitbook/assets/Wheel 2.png", alt: "A wheel", caption: "" },
      { markdown: "After, with ![an inline](a.png) image." },
    ]);
  });
  it("turns hints into quotes, files into links, and drops other tags", () => {
    const found = blocks(
      [
        '{% hint style="info" %}',
        "Take note.",
        "{% endhint %}",
        "",
        '{% file src="../.gitbook/assets/World Model.pdf" %}',
        "The world model",
        "{% endfile %}",
        "",
        '{% code title="hello.sh" %}',
        "```bash",
        "echo '{% not a tag %}'",
        "```",
        "{% endcode %}",
      ].join("\n"),
    );
    expect(found).toEqual([
      {
        markdown: [
          "> Take note.",
          "",
          "[The world model (PDF)](<../.gitbook/assets/World Model.pdf>)",
          "",
          "```bash",
          "echo '{% not a tag %}'",
          "```",
        ].join("\n"),
      },
    ]);
  });
});

describe("relink and join", () => {
  it("rewrites relative addresses and leaves the rest", () => {
    const out = relink(
      "See [water](water-availability.md), [the web](../the-food-web.md#base), [a site](https://example.org) and [below](#below).",
      (target) => `/x/${join("sectors/energy.md", target.replace(/#.*/, ""))}`,
    );
    expect(out).toBe(
      "See [water](</x/sectors/water-availability.md>), [the web](</x/the-food-web.md>), [a site](https://example.org) and [below](#below).",
    );
  });
});
