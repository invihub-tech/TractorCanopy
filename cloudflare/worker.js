import { handleApiAndUploadsRequest } from './handler.js';

export default {
  async fetch(request, env) {
    const apiResponse = await handleApiAndUploadsRequest(request, env);
    if (apiResponse) {
      return apiResponse;
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Tractorcanopz Worker is running.', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  },
};
