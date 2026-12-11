// Synced documents are stored as Redis hashes, one field per list item, so two phones editing
// different items never overwrite each other. Field names:
//   a:<list>:<id>  one item of a top-level array of {id} objects (value carries its position as "_i")
//   p:<prop>       any other top-level value
//   m              { lists: [...] } so empty lists come back as []

export const SYNC_KEYS = ['tripPrep2', 'tripInfo2', 'tripStopNotes', 'tripPlan'] as const;
export type SyncKey = (typeof SYNC_KEYS)[number];
export type Fields = Record<string, string>;

type Obj = Record<string, unknown>;
const isItemList = (v: unknown): v is { id: string }[] =>
  Array.isArray(v) && v.every(x => x && typeof x === 'object' && typeof (x as Obj).id === 'string');

export function flatten(doc: unknown): Fields {
  const out: Fields = {};
  if (!doc || typeof doc !== 'object') return out;
  const lists: string[] = [];
  for (const [k, v] of Object.entries(doc as Obj)) {
    if (isItemList(v)) {
      lists.push(k);
      v.forEach((item, i) => { out[`a:${k}:${item.id}`] = JSON.stringify({ ...item, _i: i }); });
    } else if (v !== undefined) {
      out[`p:${k}`] = JSON.stringify(v);
    }
  }
  out.m = JSON.stringify({ lists: lists.sort() });
  return out;
}

export function unflatten(fields: Fields): Obj {
  const doc: Obj = {};
  let lists: string[] = [];
  try { lists = JSON.parse(fields.m ?? '{}').lists ?? []; } catch {}
  const buckets: Record<string, Obj[]> = Object.fromEntries(lists.map(l => [l, []]));
  for (const [f, raw] of Object.entries(fields)) {
    let v: unknown;
    try { v = JSON.parse(raw); } catch { continue; }
    if (f.startsWith('a:')) {
      const list = f.slice(2, f.lastIndexOf(':'));
      (buckets[list] ??= []).push(v as Obj);
    } else if (f.startsWith('p:')) {
      doc[f.slice(2)] = v;
    }
  }
  for (const [l, items] of Object.entries(buckets)) {
    doc[l] = items.sort((x, y) => Number(x._i ?? 0) - Number(y._i ?? 0)).map(({ _i, ...rest }) => rest);
  }
  return doc;
}
