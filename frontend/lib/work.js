export const WORK_COLORS = ["sage", "blue", "rose", "lavender", "amber"];

export function workFolderImages(project) {
  const direct = (project?.thumbnails || []).filter((photo) => photo?.url);
  const fromEntries = (project?.entries || []).map((entry) => entry.image).filter((photo) => photo?.url);
  return (direct.length ? direct : fromEntries).slice(0, 3);
}

export function workFolderColor(project, index) {
  return WORK_COLORS.includes(project?.folderColor)
    ? project.folderColor
    : "amber";
}

export function isWebsiteWork(entry) {
  const normalize = value => typeof value === "string" ? value.trim().toLowerCase() : "";
  return normalize(entry?.workType) !== "brand system" && (normalize(entry?.workType) === "website" || normalize(entry?.title) === "website");
}

export function websitePreviewUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
