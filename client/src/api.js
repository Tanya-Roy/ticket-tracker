const NOT_RESPONDING = 'The server is not responding. Check that the API is running, then try again.';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options) {
  let res;
  try {
    res = await fetch(path, options);
  } catch {
    throw new ApiError(NOT_RESPONDING, 0);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok || body === null) {
    throw new ApiError(body?.message ?? NOT_RESPONDING, res.status);
  }
  return body;
}

function json(method, data) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
}

export function listTickets(status) {
  return request(status === 'all' ? '/tickets' : `/tickets?status=${status}`);
}

export function createTicket({ title, description }) {
  return request('/tickets', json('POST', { title, description: description.trim() || undefined }));
}

export function setTicketStatus(id, status) {
  return request(`/tickets/${id}/status`, json('PATCH', { status }));
}
