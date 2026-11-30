// Shared section order for Sanity and the public workspace.
export const BRAND_SECTIONS = [
  { key: "identity", title: "Logo & Identity", kind: "images" },
  { key: "colors", title: "Color Palette", kind: "colors" },
  { key: "typography", title: "Typography", kind: "typography" },
  { key: "buttons", title: "Button Variants", kind: "buttons" },
  { key: "navigation", title: "Navigation", kind: "images" },
  { key: "components", title: "Components", kind: "images" },
  { key: "forms", title: "Forms & Inputs", kind: "images" },
  { key: "imagery", title: "Imagery & Graphics", kind: "images" },
  { key: "spacing", title: "Spacing Scale", kind: "spacing" },
  { key: "radius", title: "Border Radius", kind: "radius" },
  { key: "elevation", title: "Elevation & Depth", kind: "shadows" },
  { key: "responsive", title: "Responsive Behavior", kind: "breakpoints" },
];

export function enabledBrandSections(system) {
  return BRAND_SECTIONS.filter(({ key }) => system?.[key]?.enabled === true);
}

export function isBrandSystem(workType) {
  return typeof workType === "string" && workType.trim().toLowerCase() === "brand system";
}
