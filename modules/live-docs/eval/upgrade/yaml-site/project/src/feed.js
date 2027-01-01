import { dump } from "js-yaml";

export function feed(posts) {
  return dump({ posts: posts.map((post) => ({ title: post.title, tags: post.tags ?? [] })) });
}
