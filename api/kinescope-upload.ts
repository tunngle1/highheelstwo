import { fetchKinescopeVideoInfo, initKinescopeTusUpload } from './_kinescopeSubmissions.mjs';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

function readSingleQuery(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return String(value[0] ?? '').trim();
  return String(value ?? '').trim();
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');
  const method = String(req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const videoId = readSingleQuery(req.query?.videoId);
    const info = await fetchKinescopeVideoInfo({ videoId });
    res.status(info.statusCode || (info.ok ? 200 : 400)).json(info);
    return;
  }

  if (method === 'POST') {
    const body =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};
    const filename = typeof body.filename === 'string' ? body.filename : '';
    const filesize = Number(body.filesize ?? 0);
    const title = typeof body.title === 'string' ? body.title : '';
    const description = typeof body.description === 'string' ? body.description : '';

    const init = await initKinescopeTusUpload({
      filename,
      filesize,
      title,
      description,
    });
    res.status(init.statusCode || (init.ok ? 200 : 400)).json(init);
    return;
  }

  res.status(405).json({ ok: false, error: 'Method not allowed' });
}
