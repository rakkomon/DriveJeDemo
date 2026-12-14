export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch {
    throw new ApiError('Unable to reach the local server', 0, 'NETWORK_ERROR');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError('The server returned an invalid JSON response', response.status, 'INVALID_RESPONSE');
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? 'Request failed',
      response.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
    );
  }

  return payload;
}

export async function listAcademies(filters = {}) {
  const params = new URLSearchParams();
  const allowedFilters = ['q', 'city', 'license_type', 'sort', 'limit', 'offset'];

  for (const key of allowedFilters) {
    const value = filters[key];
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const query = params.toString();
  return request(`/api/academies${query ? `?${query}` : ''}`);
}

export async function getAcademy(id) {
  const payload = await request(`/api/academies/${encodeURIComponent(id)}`);
  return payload.data;
}

export async function getAvailability(id) {
  return request(`/api/academies/${encodeURIComponent(id)}/availability`);
}

export async function createBooking(details) {
  const payload = await request('/api/bookings', {
    method: 'POST',
    body: details,
  });
  return payload.data;
}

export async function getBooking(id) {
  const payload = await request(`/api/bookings/${encodeURIComponent(id)}`);
  return payload.data;
}

export async function lookupBookings(match) {
  const payload = await request('/api/bookings/lookup', {
    method: 'POST',
    body: match,
  });
  return payload.data;
}

export async function academyLogin(email, password) {
  const payload = await request('/api/academy/login', {
    method: 'POST',
    body: { email, password },
  });
  return payload.data;
}

export async function academyLogout() {
  const payload = await request('/api/academy/logout', { method: 'POST' });
  return payload.data;
}

export async function getAcademyMe() {
  const payload = await request('/api/academy/me');
  return payload.data;
}

export async function getAcademyOverview(month) {
  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  const payload = await request(`/api/academy/overview${query}`);
  return payload.data;
}

export async function listAcademyBookings(filters = {}) {
  const params = new URLSearchParams();
  for (const key of ['month', 'status', 'search', 'page', 'limit']) {
    const value = filters[key];
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  return request(`/api/academy/bookings${query ? `?${query}` : ''}`);
}

export async function getAcademyBooking(id) {
  const payload = await request(`/api/academy/bookings/${encodeURIComponent(id)}`);
  return payload.data;
}

export async function updateAcademyBooking(id, action) {
  return request(`/api/academy/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { action },
  });
}

export async function getAcademySlots() {
  const payload = await request('/api/academy/slots');
  return payload.data;
}

export async function updateAcademySlot(month, capacity) {
  const payload = await request(`/api/academy/slots/${encodeURIComponent(month)}`, {
    method: 'PUT',
    body: { capacity },
  });
  return payload.data;
}
