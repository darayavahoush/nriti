import crypto from 'node:crypto';
import { config } from './config.js';

const COSMOS_API_VERSION = '2018-12-31';

export function isCosmosFeedbackConfigured() {
  if (process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === 'test') return false;
  return Boolean(config.cosmos?.endpoint && config.cosmos?.key);
}

function buildCosmosAuthHeader({ verb, resourceType, resourceId, date, key }) {
  const payload = `${verb.toLowerCase()}\n${resourceType.toLowerCase()}\n${resourceId}\n${date.toLowerCase()}\n\n`;
  const sig = crypto
    .createHmac('sha256', Buffer.from(key, 'base64'))
    .update(payload, 'utf8')
    .digest('base64');
  return encodeURIComponent(`type=master&ver=1.0&sig=${sig}`);
}

/**
 * Persists a single pilot feedback document into Azure Cosmos DB (NoSQL REST API).
 */
export async function saveFeedbackToCosmos(entry) {
  const { endpoint, key, database, container } = config.cosmos || {};
  if (!endpoint || !key) return null;

  const resourceId = `dbs/${database}/colls/${container}`;
  const url = `${endpoint}/${resourceId}/docs`;
  const date = new Date().toUTCString();
  const auth = buildCosmosAuthHeader({ verb: 'POST', resourceType: 'docs', resourceId, date, key });

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: auth,
      'x-ms-date': date,
      'x-ms-version': COSMOS_API_VERSION,
      'x-ms-documentdb-partitionkey': JSON.stringify([entry.id]),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(entry),
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Cosmos insert failed (${res.status}): ${body.slice(0, 200)}`);
  }

  return res.json();
}

/**
 * Lists the latest pilot feedback entries directly from Azure Cosmos DB via Document Feed.
 */
export async function listFeedbackFromCosmos(limit = 200) {
  const { endpoint, key, database, container } = config.cosmos || {};
  if (!endpoint || !key) return [];

  const resourceId = `dbs/${database}/colls/${container}`;
  const url = `${endpoint}/${resourceId}/docs`;
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 200));

  const docs = [];
  let continuation = null;

  do {
    const date = new Date().toUTCString();
    const auth = buildCosmosAuthHeader({ verb: 'GET', resourceType: 'docs', resourceId, date, key });
    const headers = {
      Authorization: auth,
      'x-ms-date': date,
      'x-ms-version': COSMOS_API_VERSION,
      'x-ms-max-item-count': String(safeLimit),
    };
    if (continuation) headers['x-ms-continuation'] = continuation;

    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Cosmos read failed (${res.status}): ${body.slice(0, 200)}`);
    }

    const data = await res.json();
    if (Array.isArray(data?.Documents)) {
      for (const d of data.Documents) {
        docs.push({
          id: d.id,
          rating: d.rating,
          category: d.category,
          message: d.message,
          route: d.route,
          theme: d.theme,
          language: d.language,
          createdAt: d.createdAt,
        });
      }
    }
    continuation = res.headers.get('x-ms-continuation');
  } while (continuation && docs.length < safeLimit * 2);

  docs.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  return docs.slice(0, safeLimit);
}
