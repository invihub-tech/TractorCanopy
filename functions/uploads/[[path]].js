import { handleApiAndUploadsRequest } from '../../cloudflare/handler.js';

export async function onRequest(context) {
  const response = await handleApiAndUploadsRequest(context.request, context.env);
  return response || new Response('Not Found', { status: 404 });
}
