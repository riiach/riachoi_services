import { createHash } from 'node:crypto';
import { z } from 'zod';
import { canvasSize, changesPerRequest, isVisitorId, maxStrokePoints } from '@/lib/guestbook.mjs';
import { readGuestbook, writeGuestbook } from '@/lib/repository/guestbook';

const pagesOrigin = 'https://riiach.github.io';
const maxRequestSize = 720000;
const x = z.number().min(0).max(canvasSize.width + 1);
const y = z.number().min(0).max(canvasSize.height + 1);
const assetId = z.union([z.number().int().min(1).max(30), z.string().max(40)]).optional();
const entry = z.object({
  type: z.enum(['note', 'sticker', 'tape', 'pencil', 'highlighter']),
  x, y, authorName: z.string().trim().max(24), noteId: assetId, stickerId: assetId,
  width: z.number().min(0).max(560).optional(), angle: z.number().min(-180).max(180).optional(),
  text: z.string().max(120).optional(), ink: z.number().int().min(0).max(4).optional(),
  points: z.array(z.tuple([x, y])).min(1).max(maxStrokePoints).optional(),
}).refine(value => !['pencil', 'highlighter'].includes(value.type) || value.points);
const changesSchema = z.array(z.object({
  id: z.string().refine(isVisitorId), revision: z.number().int().positive(), entry: entry.nullable(),
})).min(1).max(changesPerRequest).refine(changes => new Set(changes.map(change => change.id.toLowerCase())).size === changes.length);

function headers(request) {
  return {
    'Cache-Control': 'no-store', Vary: 'Origin',
    ...(request.headers.get('origin') === pagesOrigin && {
      'Access-Control-Allow-Origin': pagesOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    }),
  };
}

function visitorHash(request) {
  const id = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  return isVisitorId(id) ? createHash('sha256').update(id.toLowerCase()).digest('hex') : '';
}

function json(request, body, status = 200) {
  return Response.json(body, {status, headers: headers(request)});
}

export function OPTIONS(request) {
  return new Response(null, {status: 204, headers: headers(request)});
}

export async function GET(request) {
  try {
    return json(request, await readGuestbook(visitorHash(request)));
  } catch (error) {
    console.error('Guestbook read failed', error.code ?? error.name);
    return json(request, {error: 'Guestbook is unavailable.'}, 503);
  }
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin && origin !== pagesOrigin) {
    return json(request, {error: 'Unexpected origin.'}, 403);
  }
  const ownerHash = visitorHash(request);
  if (!ownerHash) return json(request, {error: 'Missing visitor identity.'}, 401);
  if (Number(request.headers.get('content-length')) > maxRequestSize) {
    return json(request, {error: 'Guestbook request is too large.'}, 413);
  }
  let result;
  try {
    const body = await request.text();
    if (body.length > maxRequestSize) return json(request, {error: 'Guestbook request is too large.'}, 413);
    result = changesSchema.safeParse(JSON.parse(body));
  } catch {
    return json(request, {error: 'Invalid guestbook request.'}, 400);
  }
  if (!result.success) return json(request, {error: 'Invalid guestbook changes.'}, 400);
  try {
    await writeGuestbook(ownerHash, result.data);
    return json(request, {saved: true});
  } catch (error) {
    console.error('Guestbook write failed', error.code ?? error.name);
    return json(request, {error: 'Guestbook is unavailable.'}, 503);
  }
}
