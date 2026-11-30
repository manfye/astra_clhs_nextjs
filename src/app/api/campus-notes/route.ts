import {get, list, put} from '@vercel/blob';
import {destinations, nearestDestination} from '../../../../blender/game/campus-destinations.mjs';
import {createCampusNavigation} from '../../../../blender/game/campus-navigation.mjs';
import layout from '../../../../blender/game/campus/navigation.json';
import hall from '../../../../blender/game/dewan-collision.json';
import car from '../../../../blender/game/kancil/placement.json';

const navigation = createCampusNavigation({...layout, obstacles: [...layout.obstacles, car.collision]}, hall);
const areaIds = new Set(destinations.map(d => d.id));
const configured = () => Boolean(process.env.CAMPUS_NOTES_BLOB_READ_WRITE_TOKEN);
const options = () => ({token: process.env.CAMPUS_NOTES_BLOB_READ_WRITE_TOKEN});
const error = (message: string, status: number) => Response.json({error: message}, {status});
const unavailable = () => error('Campus notes are temporarily unavailable. Please try again later.', 503);

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const area = query.get('area') ?? '';
  const cursor = query.get('cursor');
  if (!areaIds.has(area) || (cursor && cursor.length > 2048)) return error('Choose a campus location.', 400);
  if (!configured()) return unavailable();
  try {
    const page = await list({...options(), prefix: 'memories/v1/' + area + '/', limit: 12, cursor: cursor ?? undefined});
    const notes = await Promise.all(page.blobs.map(async entry => {
      const result = await get(entry.url, {...options(), access: 'private'});
      return result?.statusCode === 200 ? new Response(result.stream).json() : null;
    }));
    return Response.json({notes: notes.filter(Boolean), cursor: page.hasMore ? page.cursor : null}, {
      headers: {'Cache-Control': 'public, max-age=0, s-maxage=30'}
    });
  } catch { return unavailable(); }
}

export async function POST(request: Request) {
  // Next may reconstruct request.url using an internal hostname behind the campus domain.
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !(origin === new URL(request.url).origin ||
      (request.headers.get('sec-fetch-site') === 'same-origin' && host &&
       (origin === 'https://' + host || origin === 'http://' + host)))) {
    return error('Post from the campus explorer.', 403);
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) return error('Expected a JSON note.', 415);
  const reader = request.body?.getReader();
  if (!reader) return error('Write a note first.', 400);
  let input;
  try {
    const parts: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4096) { await reader.cancel(); return error('This note is too long.', 413); }
      parts.push(value);
    }
    input = JSON.parse(Buffer.concat(parts).toString('utf8'));
  } catch { return error('Invalid note.', 400); }
  const {id, text, name = '', year = '', x, z} = input ?? {};
  if (typeof id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id) ||
      typeof text !== 'string' || !text.trim() || text.length > 300 ||
      typeof name !== 'string' || name.length > 48 ||
      typeof year !== 'string' || (year && !/^\d{4}$/.test(year)) ||
      !Number.isFinite(x) || !Number.isFinite(z) || !navigation.valid(x,z)) return error('Check the note, batch year and campus spot.', 400);
  if (!configured()) return unavailable();
  const area = nearestDestination(x,z);
  const note = {id, text: text.trim(), name: name.trim(), year, date: new Date().toISOString(),
    area: area.id, spot: area.name, x, y: navigation.floorAt(x,z), z};
  const pathname = 'memories/v1/' + area.id + '/' + id + '.json';
  try {
    await put(pathname, JSON.stringify(note), {...options(), access: 'private', contentType: 'application/json',
      addRandomSuffix: false, allowOverwrite: false});
    return Response.json({note}, {status: 201});
  } catch {
    // A successful upload whose response was interrupted can be retried with the same ID.
    try {
      const stored = await get(pathname, {...options(), access: 'private', useCache: false});
      if (stored?.statusCode === 200) {
        const existing = await new Response(stored.stream).json();
        if (['text','name','year','x','z'].every(k => existing[k] === note[k as keyof typeof note])) return Response.json({note: existing});
        return error('This note has already been pinned.', 409);
      }
    } catch { /* Report the original storage failure without exposing provider details. */ }
    return unavailable();
  }
}
