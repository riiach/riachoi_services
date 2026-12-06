import { useEffect, useRef, useState } from 'react';
import {
  changesPerRequest, guestbookRequestChanges, mergeGuestbook, nextRevision, openGuestbook, storageKey,
} from '../lib/guestbook.mjs';

const endpoint = process.env.NEXT_PUBLIC_PAGES_BASE_PATH ?
  'https://riachoistudio.com/api/guestbook' : '/api/guestbook';

function persist(board) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({version: 2, ownerId: board.ownerId, name: board.name,
      entries: board.entries.filter(entry => entry.ownerId === board.ownerId),
      pending: [...board.pending.values()], revision: board.revision}));
    return true;
  } catch {
    return false;
  }
}

async function request(ownerId, changes, signal) {
  const headers = {Authorization: `Bearer ${ownerId}`};
  if (changes) headers['Content-Type'] = 'application/json';
  const response = await fetch(endpoint, {headers, signal, cache: 'no-store',
    ...(changes && {method: 'POST', body: JSON.stringify(guestbookRequestChanges(changes))})});
  if (!response.ok) throw new Error(`Guestbook sync failed (${response.status})`);
  return response.json();
}

export function useGuestbook() {
  const current = useRef(null);
  const queueSync = useRef(() => {});
  const [board, setBoard] = useState(null);
  const [syncMessage, setSyncMessage] = useState('');

  useEffect(() => {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
    const visitor = openGuestbook(saved, () => crypto.randomUUID());
    current.current = visitor;
    persist(visitor);
    setBoard({...visitor});

    const controller = new AbortController();
    let running = false;
    let timer;
    let delay = 1000;
    function schedule(wait = 250) {
      clearTimeout(timer);
      timer = setTimeout(sync, wait);
    }
    async function sync() {
      if (running || controller.signal.aborted) return;
      running = true;
      try {
        while (visitor.pending.size) {
          const batch = [...visitor.pending.values()].slice(0, changesPerRequest);
          await request(visitor.ownerId, batch, controller.signal);
          if (controller.signal.aborted) return;
          for (const change of batch) {
            if (visitor.pending.get(change.id) === change) visitor.pending.delete(change.id);
          }
          persist(visitor);
        }
        const {entries, revision} = await request(visitor.ownerId, null, controller.signal);
        if (controller.signal.aborted) return;
        visitor.revision = Math.max(visitor.revision, revision || 0);
        visitor.entries = mergeGuestbook(entries, visitor.pending, visitor.ownerId);
        persist(visitor);
        setBoard({...visitor});
        setSyncMessage('');
        delay = 1000;
        if (visitor.pending.size) schedule();
      } catch {
        if (controller.signal.aborted) return;
        const backedUp = persist(visitor);
        setSyncMessage(visitor.pending.size ? (backedUp ? 'Saved on this device. Retrying sync…' : 'Changes are still waiting to be saved.') : 'Guestbook is reconnecting…');
        schedule(delay);
        delay = Math.min(delay * 2, 30000);
      } finally {
        running = false;
      }
    }
    const reconnect = () => schedule(0);
    queueSync.current = schedule;
    reconnect();
    window.addEventListener('online', reconnect);
    window.addEventListener('focus', reconnect);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener('online', reconnect);
      window.removeEventListener('focus', reconnect);
    };
  }, []);

  function updateEntries(update, name) {
    const visitor = current.current;
    if (!visitor) return;
    const before = new Map(visitor.entries.filter(entry => entry.ownerId === visitor.ownerId).map(entry => [entry.id, entry]));
    visitor.entries = update(visitor.entries);
    if (name !== undefined) visitor.name = name;
    function record(id, entry) {
      visitor.revision = nextRevision(visitor.revision);
      visitor.pending.set(id, {id, revision: visitor.revision, entry});
    }
    for (const entry of visitor.entries) {
      if (entry.ownerId !== visitor.ownerId) continue;
      if (before.get(entry.id) !== entry) record(entry.id, entry);
      before.delete(entry.id);
    }
    for (const id of before.keys()) record(id, null);
    const backedUp = persist(visitor);
    if (!backedUp) setSyncMessage('Changes are still waiting to be saved.');
    setBoard({...visitor});
    queueSync.current();
  }

  return {
    entries: board?.entries ?? [], name: board?.name ?? 'User1', ownerId: board?.ownerId ?? null,
    loaded: Boolean(board), syncMessage, updateEntries,
  };
}
