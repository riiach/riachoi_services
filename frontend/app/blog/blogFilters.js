const hiddenCategories = new Set(["About", "Services"]);

export function isBlogCategory(category) {
  return !!category && !hiddenCategories.has(category.title) && !hiddenCategories.has(category.parent?.title);
}

export function isBlogPost(post) {
  return Boolean(post?.slug && !post.categories?.some(category => category && !isBlogCategory(category)));
}
