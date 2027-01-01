import { load, YAML11_SCHEMA } from "js-yaml";

/** A post is a block of settings between two --- lines, then the text. */
export function parsePost(source) {
  const [, head, body] = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return { ...load(head, { schema: YAML11_SCHEMA }), body: body.trim() };
}

/** Posts that are already published, newest first. */
export function published(sources, now = new Date()) {
  return sources
    .map(parsePost)
    .filter((post) => post.date <= now)
    .sort((a, b) => b.date - a.date);
}
