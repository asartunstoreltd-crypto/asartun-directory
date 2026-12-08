

// Reads the real reason behind a failed Edge Function call. Supabase hides the response
// body of a non-2xx answer inside error.context; our functions use {error}, the platform
// itself (not deployed, invalid JWT) uses {message}. Without this the admin only ever sees
// "Edge Function returned a non-2xx status code".
export async function getEdgeFunctionErrorMessage(error, fallback) {
  let message = (error && error.message) || fallback;

  try {
    const response = error && error.context;

    if (response && typeof response.json === 'function') {
      const status = response.status;
      const details = await response.json();
      const detail = details?.error || details?.message;

      if (detail) {
        message = typeof detail === 'string' ? detail : JSON.stringify(detail);
      }

      if (status && !String(message).includes(String(status))) {
        message = `${message} (HTTP ${status})`;
      }
    }
  } catch {
    // Keep the best message we already have.
  }

  return message || fallback;
}
