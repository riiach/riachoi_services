export const editorialGroups = [
  { name: "writing", title: "Writing", default: true },
  { name: "publishing", title: "Publishing" },
];

export function editorialField(field) {
  return {
    ...field,
    group: ["title", "summary", "content", "featuredImage"].includes(field.name) ? "writing" : "publishing",
  };
}

export const webLink = (name, title) => ({
  name, title, type: "url",
  validation: (Rule) => Rule.uri({ scheme: ["http", "https"] }),
});
