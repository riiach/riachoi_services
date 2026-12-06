import assert from 'node:assert/strict';
import test from 'node:test';
import {canvasSize, guestbookRequestChanges, maxStrokePoints, mergeGuestbook, openGuestbook} from '../lib/guestbook.mjs';

const ownerId = '8df5f63f-28b2-4b2f-8c2b-bd8323e72561';
const noteId = '4242cae0-c647-4883-b2bd-a3f0dcd06352';
const drawId = '79218d62-2e5e-4ecb-94fb-35ae08a8d8e6';

function restore(value) {
  return openGuestbook(value, () => ownerId);
}

test('existing browser entries are queued for upload without moving world positions', () => {
  const board = restore({name: 'Ria', entries: [
    {id: noteId, type: 'note', x: 50, y: 50, text: 'Hello'},
    {id: drawId, type: 'pencil', space: 'world', x: 20, y: 5, points: [[20, 5], [21, 6]]},
  ]});
  assert.equal(board.entries[0].x, canvasSize.width / 2);
  assert.equal(board.entries[0].y, canvasSize.height / 2);
  assert.equal(board.entries[0].ownerId, ownerId);
  assert.deepEqual(board.entries[1].points, [[20, 5], [21, 6]]);
  assert.deepEqual([...board.pending.keys()], [noteId, drawId]);
});

test('a reload keeps unacknowledged edits and doesn’t recreate removed marks from a server snapshot', () => {
  const note = {id: noteId, ownerId, type: 'note', space: 'world', x: 20, y: 3, text: 'New text'};
  const board = restore(JSON.parse(JSON.stringify({version: 2, ownerId, entries: [note], pending: [
    {id: noteId, revision: 10, entry: note}, {id: drawId, revision: 11, entry: null},
  ], revision: 11})));
  const result = mergeGuestbook([
    {id: noteId, entry: {...note, text: 'Old text'}, owned: true},
    {id: drawId, entry: {type: 'pencil'}, owned: true},
  ], board.pending, ownerId);
  assert.deepEqual(result, [note]);
});

test('request payload limits stroke size, keeps endpoints, and excludes the visitor ID', () => {
  const points = Array.from({length: maxStrokePoints + 7}, (_, i) => [i / 2, i / 2]);
  const [change] = guestbookRequestChanges([{
    id: drawId, revision: 53, entry: {id: drawId, ownerId, type: 'pencil', x: 0, y: 0, points},
  }]);
  assert.equal(change.entry.points.length, maxStrokePoints);
  assert.deepEqual(change.entry.points[0], points[0]);
  assert.deepEqual(change.entry.points.at(-1), points.at(-1));
  assert.equal(Object.hasOwn(change.entry, 'ownerId'), false);
});
