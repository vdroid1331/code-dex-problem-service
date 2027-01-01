const MAX_BYTES = 100_000;

/** An answer that isn't what was asked for. Its message is for the user. */
export class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

export function send(response, status, body, headers = {}) {
  const hasBody = body !== undefined;
  response.writeHead(status, { ...(hasBody && { "content-type": "application/json" }), ...headers });
  response.end(hasBody ? JSON.stringify(body) : undefined);
}

export async function readJson(request) {
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    // The rest is read, too, or the sender would only see a broken connection. But it isn't kept
    if (size <= MAX_BYTES) parts.push(part);
  }
  if (size > MAX_BYTES) throw new HttpError(413, "This is too long");
  try {
    return JSON.parse(Buffer.concat(parts).toString());
  } catch {
    throw new HttpError(400, "This isn't JSON");
  }
}
