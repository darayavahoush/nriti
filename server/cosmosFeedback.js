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
 * Queries the latest pilot feedback entries directly from Azure Cosmos DB.
 */
export async function listFeedbackFromCosmos(limit = 200) {
  const { endpoint, key, database, container } = config.cosmos || {};
  if (!endpoint || !key) return [];

  const resourceId = `dbs/${database}/colls/${container}`;
  const url = `${endpoint}/${resourceId}/docs`;
  const date = new Date().toUTCString();
  const auth = buildCosmosAuthHeader({ verb: 'POST', resourceType: 'docs', resourceId, date, key });
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 200));

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: auth,
      'x-ms-date': date,
      'x-ms-version': COSMOS_API_VERSION,
      'x-ms-documentdb-isquery': 'True',
      'x-ms-documentdb-query-enablecrosspartition': 'True',
      'Content-Type': 'application/query+json',
    },
    body: JSON.stringify({
      query: `SELECT TOP ${safeLimit} c.id, c.rating, c.category, c.message, c.route, c.theme, c.language, c.createdAt FROM c ORDER BY c.createdAt DESC`,
    }),
    signal: AbortSignal.timeout(6000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Cosmos query failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  return Array.isArray(data?.Documents) ? data.Documents : [];
}
