// Pure helpers shared by the blog controls and regression tests.
export const postTags = post => [...new Set(
  (typeof post.keyword === "string" ? post.keyword.split(",") : [])
    .map(value => value.trim().toLowerCase()).filter(Boolean)
)];

export const categoryPosts = (posts, root) => root === "all" ? posts : posts.filter(post =>
  post.categories?.some(category => category && (category._id === root || category.parent?._id === root))
);

export function availableTags(posts) {
  const labels = new Map();
  for (const post of posts) {
    for (const tag of (typeof post.keyword === "string" ? post.keyword.split(",") : [])) {
      const label = tag.trim();
      if (label && !labels.has(label.toLowerCase())) labels.set(label.toLowerCase(), label);
    }
  }
  return [...labels].sort((a,b) => a[1].localeCompare(b[1]));
}

export function filterPosts(posts, subcategories, tags) {
  return posts.filter(post =>
    (!subcategories.length || post.categories?.some(category => category && subcategories.includes(category._id))) &&
    (!tags.length || postTags(post).some(tag => tags.includes(tag)))
  );
}

const pinned = post => Number(post.pinned === true || post.pinned === 1 || post.pinned === "1");
const date = post => Date.parse(post.publishedAt || "") || 0;

export function sortPosts(posts, order) {
  return [...posts].sort((a,b) => {
    if (order === "popular") return pinned(b) - pinned(a) || date(b) - date(a);
    return order === "oldest" ? date(a) - date(b) : date(b) - date(a);
  });
}
