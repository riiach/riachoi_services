import { webLink } from "./editorial";

const legacyFields = [
    {
      name: "thumbnails",
      title: "Folder thumbnails (0–3)",
      description: "These are the images peeking out of the folder. Only the first three are ever shown.",
      type: "array",
      of: [{ type: "image", options: { hotspot: true }, fields: [{ name: "alt", title: "Alt text", type: "string" }] }],
      validation: (Rule) => Rule.max(3),
    },
    {
      name: "workTypes",
      title: "Work types",
      description: "Create the work categories for this project (e.g. Email, Website, Brand System). These become the dropdown choices in Work → Project Detail.",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
      validation: (Rule) => Rule.unique(),
    },
    {
      name: "folderColor",
      title: "Glassy folder color",
      type: "string",
      options: { layout: "radio", list: [
        { title: "Sage fog", value: "sage" },
        { title: "Blue fog", value: "blue" },
        { title: "Rose fog", value: "rose" },
        { title: "Lavender fog", value: "lavender" },
        { title: "Amber fog", value: "amber" },
      ] },
      initialValue: "amber",
    },
    { name: "order", title: "Display order", type: "number", initialValue: 0, validation: (Rule) => Rule.integer().min(0) },
].map(field => ({ ...field, hidden: true }));

const image = (name, title) => ({
  name, title, type: "image", options: { hotspot: true },
  fields: [{ name: "alt", title: "Alt text", type: "string" }],
});

export default {
  name: "workProject",
  title: "Work Project",
  type: "document",
  fields: [
    ...legacyFields,
    image("thumbnail", "썸네일"),
    { ...image("workImage", "작업 사진 또는 GIF"), options: { accept: "image/*" } },
    { name: "title", title: "이름", type: "string", validation: Rule => Rule.required() },
    { name: "slug", title: "URL", type: "slug", options: { source: "title" }, validation: Rule => Rule.required() },
    { name: "projectDate", title: "작업 날짜", type: "date" },
    { name: "companyIntro", title: "회사 소개", type: "text", rows: 4 },
    { name: "workDescription", title: "작업 내용", type: "text", rows: 6 },
    {
      name: "deliverables", title: "작업 내용 추가", type: "array",
      of: [{
        name: "workDeliverable", title: "작업 내용 추가", type: "object",
        fields: [
          image("previewImage", "썸네일"),
          { name: "workType", title: "작업 구분", type: "string", validation: Rule => Rule.required() },
          { name: "introduction", title: "작업 소개", type: "text", rows: 3 },
          { name: "description", title: "작업 내용", type: "text", rows: 6 },
          { name: "duration", title: "Time", type: "string" },
          { name: "price", title: "Price", type: "number", validation: Rule => Rule.min(0) },
          { name: "client", title: "Client", type: "string" },
          { name: "date", title: "Date", type: "date" },
          webLink("websiteUrl", "Workspace"),
        ],
        preview: { select: { title: "workType", subtitle: "introduction", media: "previewImage" } },
      }],
    },
  ],
  preview: { select: { title: "title", subtitle: "projectDate", media: "thumbnail" } },
};
