// src/lib/seo/jsonLd.ts
// Serialize JSON-LD for an inline <script type="application/ld+json">.
//
// JSON.stringify alone is not safe inside a <script>: a string such as
// "</script><img …>" (a URL slug, a chart name) ends the tag early and the rest
// is parsed as HTML. Escaping <, > and & as JSON unicode escapes keeps the
// JSON identical for parsers while the HTML tokenizer never sees a tag.
// U+2028 / U+2029 are escaped too: they are line terminators in older JS engines.

const UNSAFE = /[<>&\u2028\u2029]/g

const ESCAPES: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(UNSAFE, (ch) => ESCAPES[ch])
}
