import { BRAND_SECTIONS } from "../../lib/brandSystem";

const string = (name, title, extra = {}) => ({ name, title, type: "string", ...extra });
const text = (name, title) => ({ name, title, type: "text", rows: 3 });
const hex = (name, title) => string(name, title, {
  description: "Hex color, e.g. #A0B49F",
  validation: (Rule) => Rule.regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/).error("Enter a valid hex color."),
});
const number = (name, title, max = 2000) => ({
  name, title, type: "number", validation: (Rule) => Rule.min(0).max(max),
});
const image = (name, title) => ({
  name, title, type: "image", options: { hotspot: true }, fields: [string("alt", "Alt text")],
});
const codeFields = (prefix = "", defaultTitle = "Image") => {
  const key = (name) => prefix ? prefix + name[0].toUpperCase() + name.slice(1) : name;
  const isCode = ({ parent }) => parent?.[key("visualMode")] === "code";
  return [
    string(key("visualMode"), "Visual source", { initialValue: "image", options: { list: [{ title: defaultTitle, value: "image" }, { title: "HTML & CSS", value: "code" }], layout: "radio", direction: "horizontal" } }),
    { ...text(key("html"), "HTML"), rows: 12, hidden: (ctx) => !isCode(ctx) },
    { ...text(key("css"), "CSS"), rows: 12, hidden: (ctx) => !isCode(ctx) },
  ];
};
const visualFields = [
  ...codeFields(),
  { ...image("image", "Example image"), hidden: ({ parent }) => parent?.visualMode === "code" },
];
const rowFields = {
  images: [...visualFields, text("sample", "Example text")],
  colors: [hex("hex", "Color / HEX"), string("group", "Group (e.g. Primary, Surface, Text)")],
  typography: [string("fontFamily", "Font family"), number("size", "Font size (px)", 160),
    number("weight", "Font weight", 1000), number("lineHeight", "Line height (unitless)", 5),
    { name: "letterSpacing", title: "Letter spacing (px)", type: "number" }, text("sample", "Sample text")],
  buttons: [...codeFields("", "Design tokens"), string("sample", "Button label"), { name: "darkPreview", title: "Dark preview background", type: "boolean", initialValue: false, description: "Enable for white or light buttons. Only the specimen background changes." }, hex("background", "Background"), hex("foreground", "Text color"),
    hex("border", "Border color"), number("radius", "Corner radius (px)"), number("paddingX", "Horizontal padding (px)", 100),
    number("paddingY", "Vertical padding (px)", 100)],
  spacing: [number("value", "Spacing (px)", 500)],
  radius: [number("value", "Corner radius (px)")],
  shadows: [...visualFields, string("shadow", "CSS box-shadow", { description: "Example: 0 4px 12px rgba(0,0,0,.12). Used when no example image or code is selected." })],
  breakpoints: [number("value", "Minimum width (px)", 10000), string("range", "Width range (optional)")],
};
const sectionFields = BRAND_SECTIONS.map(({ key, title, kind }) => ({
  name: key, title, type: "object",
  initialValue: { enabled: false },
  fields: [
    { name: "enabled", title: "Show this section", type: "boolean", initialValue: false },
    { ...string("heading", "Section heading (optional)"), hidden: ({ parent }) => !parent?.enabled },
    { ...text("description", "Section description"), hidden: ({ parent }) => !parent?.enabled },
    {
      name: "items", title: "Examples / design tokens", type: "array",
      hidden: ({ parent }) => !parent?.enabled,
      of: [{
        type: "object", name: "brandExample",
        fields: [string("name", "Name", { validation: (Rule) => Rule.required() }), ...rowFields[kind], text("description", "Usage / notes")],
        preview: { select: { title: "name", subtitle: kind === "colors" ? "hex" : "description" } },
      }],
    },
  ],
}));

export default {
  name: "brandSystem", title: "Brand System", type: "document",
  fields: [
    { name: "project", title: "Parent project", type: "reference", to: [{ type: "workProject" }],
      validation: (Rule) => Rule.required().custom(async (value, context) => {
        if (!value?._ref || !context.document?._id) return true;
        const id = context.document._id.replace(/^drafts\./, "");
        const count = await context.getClient({ apiVersion: "2025-02-19" }).withConfig({ perspective: "raw", useCdn: false }).fetch(
          'count(*[_type == "brandSystem" && project._ref == $project && !(_id in [$id, $draft])])',
          { project: value._ref, id, draft: "drafts." + id }
        );
        return count === 0 || "This project already has a Brand System. Edit the existing document.";
      }),
    },
    { name: "fontAssets", title: "Font Assets", type: "array", of: [{
      type: "object", name: "brandFont", fields: [
        string("family", "Font family", { validation: Rule => Rule.required().regex(/^[\p{L}\p{N} _-]+$/u) }),
        string("source", "Font source", { initialValue: "google", options: { list: [{title:"Google Fonts",value:"google"},{title:"Custom font file",value:"file"}], layout:"radio" }, validation: Rule => Rule.required() }),
        { name: "weights", title: "Font weights", type: "array", of: [{type:"number"}], options: {list: [100,200,300,400,500,600,700,800,900].map(value => ({title:String(value),value}))}, initialValue:[400], hidden: ({parent}) => parent?.source === "file" },
        { ...number("weight", "File font weight", 1000), initialValue:400, hidden: ({parent}) => parent?.source !== "file" },
        { name:"file", title:"Custom font file", type:"file", options:{accept:".woff2,.woff,.ttf,.otf"}, hidden:({parent}) => parent?.source !== "file", validation: (Rule) => Rule.custom((value,ctx) => ctx.parent?.source !== "file" || value?.asset ? true : "Upload a font file.") },
      ], preview:{select:{title:"family",subtitle:"source"}}
    }] },
    ...codeFields("logo"),
    { ...image("logo", "Company logo"), hidden: ({ parent }) => parent?.logoVisualMode === "code" },
    string("heading", "Overview heading", { description: "Defaults to the project name + Brand System." }),
    text("description", "Brand overview"),
    ...sectionFields,
  ],
  preview: { select: { title: "project.title", subtitle: "heading", media: "logo" } },
};
