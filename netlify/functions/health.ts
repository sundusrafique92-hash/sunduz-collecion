import { getHealthStatus } from '../../server-lib/chatHandler.ts';

export default async function handler(): Promise<Response> {
  const result = getHealthStatus();
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const config = {
  path: '/api/health',
};
