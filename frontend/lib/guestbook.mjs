export const storageKey = 'studio-guestbook-v1';
export const canvasSize = {width: 4480, height: 2640};
export const maxStrokePoints = 4096;
export const changesPerRequest = 8;
export const isDrawing = type => type === 'pencil' || type === 'highlighter';
export const isVisitorId = value => typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

function restoreEntry(entry, ownerId, name) {
  if (!entry || !isVisitorId(entry.id) || (entry.ownerId && entry.ownerId !== ownerId) ||
      !['note', 'sticker', 'tape', 'pencil', 'highlighter'].includes(entry.type) ||
      !Number.isFinite(entry.x) || !Number.isFinite(entry.y)) return null;

  const scaleX = entry.space === 'world' ? 1 : canvasSize.width / 100;
  const scaleY = entry.space === 'world' ? 1 : canvasSize.height / 100;
  const points = Array.isArray(entry.points) ?
    entry.points.filter(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) : null;
  if (isDrawing(entry.type) && !points?.length) return null;

  return {...entry, space: 'world', ownerId,
    authorName: typeof entry.authorName === 'string' ? entry.authorName.slice(0, 24) : name,
    x: entry.x * scaleX, y: entry.y * scaleY,
    ...(points && {points: points.map(([x, y]) => [x * scaleX, y * scaleY])})};
}

export function nextRevision(previous = 0) {
  return Math.max(Date.now() * 1000, previous + 1);
}

export function openGuestbook(saved, makeId) {
  const ownerId = isVisitorId(saved?.ownerId) ? saved.ownerId : makeId();
  const name = typeof saved?.name === 'string' && saved.name.trim() ? saved.name.slice(0, 24) : 'User1';
  const entries = (Array.isArray(saved?.entries) ? saved.entries : [])
    .map(entry => restoreEntry(entry, ownerId, name)).filter(Boolean);
  const pending = new Map();
  let revision = 0;
  if (saved?.version === 2) {
    revision = Number.isSafeInteger(saved.revision) ? saved.revision : 0;
    for (const change of Array.isArray(saved.pending) ? saved.pending : []) {
      if (isVisitorId(change?.id) && Number.isSafeInteger(change.revision)) pending.set(change.id, change);
    }
  } else {
    for (const entry of entries) {
      revision = nextRevision(revision);
      pending.set(entry.id, {id: entry.id, revision, entry});
    }
  }
  return {entries, ownerId, name, pending, revision};
}

export function mergeGuestbook(entries, pending, ownerId) {
  const merged = new Map(entries.map(({entry, owned, id}) => [id, {
    ...entry, id, space: 'world', ownerId: owned ? ownerId : null,
  }]));
  for (const {id, entry} of pending.values()) {
    if (entry) merged.set(id, entry);
    else merged.delete(id);
  }
  return [...merged.values()];
}

export function guestbookRequestChanges(changes) {
  return changes.map(({id, revision, entry}) => {
    if (!entry) return {id, revision, entry: null};
    const {type, x, y, authorName, ink, text, noteId, stickerId, width, angle, points} = entry;
    const round = value => Math.round(value * 100) / 100;
    const length = Math.min(points?.length ?? 0, maxStrokePoints);
    return {id, revision, entry: {type, x: round(x), y: round(y), authorName, ink, text, noteId, stickerId, width, angle,
      ...(length && {points: Array.from({length}, (_, index) => {
        const sourceIndex = Math.floor(index * (points.length - 1) / Math.max(1, length - 1));
        return points[sourceIndex].map(round);
      })}),
    }};
  });
}
