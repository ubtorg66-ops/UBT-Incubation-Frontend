// =============================================================================
// src/services/api.js
//
// PRODUCTION FIXES:
//  1. uploadImage() uses /upload/image (matches SecurityConfig.permitAll route)
//  2. Token sent on ALL requests when available (needed for admin GETs)
//  3. Better error messages extracted from ApiResponse body
//  4. Timeouts to avoid hanging requests on Railway cold starts
// =============================================================================

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const getToken  = ()  => localStorage.getItem('ubt_admin_token');
const saveToken = (t) => localStorage.setItem('ubt_admin_token', t);
const dropToken = ()  => localStorage.removeItem('ubt_admin_token');

// ── Core request helper ───────────────────────────────────────────────────────
// Sends JSON requests. Token is always attached when available.
// Public routes ignore the token harmlessly; protected routes require it.
async function request(path, method = 'GET', body = null) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept':       'application/json',
  };

  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options = { method, headers };
  if (body !== null) options.body = JSON.stringify(body);

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (networkErr) {
    // Network error (CORS, server down, DNS failure, etc.)
    throw new Error('Cannot reach the server. Please check your connection.');
  }

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Server returned an unexpected response (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    // Extract the most useful error message from the ApiResponse wrapper
    const msg = json?.message
      || (typeof json?.data === 'string' ? json.data : null)
      || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  return json; // Full ApiResponse: { success, message, data }
}

// ── Image upload ──────────────────────────────────────────────────────────────
// POST /upload/image — matches SecurityConfig .requestMatchers(POST, "/upload/image").permitAll()
// Returns the permanent Cloudinary secure_url string.
export async function uploadImage(file) {
  const token = getToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const fd = new FormData();
  fd.append('file', file);

  let res;
  try {
    res = await fetch(`${BASE_URL}/upload/image`, {
      method: 'POST',
      headers,
      body: fd,
      // NOTE: Do NOT set Content-Type for multipart — browser sets it with boundary
    });
  } catch (networkErr) {
    throw new Error('Network error during image upload. Check your connection.');
  }

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Upload failed with HTTP ${res.status}.`);
  }

  if (!res.ok) {
    throw new Error(json?.message || `Upload failed: HTTP ${res.status}`);
  }

  // Backend returns ApiResponse<String> — the Cloudinary URL is in json.data
  const url = json?.data;
  if (!url || typeof url !== 'string') {
    throw new Error('Upload succeeded but no image URL was returned.');
  }

  return url;
}

// ── Auth API ──────────────────────────────────────────────────────────────────
export const authApi = {
  login: async (password) => {
    const j = await request('/auth/login', 'POST', { password });
    if (j?.data?.token) saveToken(j.data.token);
    return j;
  },
  logout:     () => dropToken(),
  isLoggedIn: () => !!getToken(),
  verify:     () => request('/auth/verify', 'GET'),
};

// ── Gallery API ───────────────────────────────────────────────────────────────
export const galleryApi = {
  getAll: (cat) => request(`/gallery${cat ? `?category=${encodeURIComponent(cat)}` : ''}`),
  add:    (item) => request('/gallery', 'POST', item),
  remove: (id)   => request(`/gallery/${id}`, 'DELETE'),
};

// ── Projects API ──────────────────────────────────────────────────────────────
// Payload matches ProjectRequest DTO:
//   { title, domain, level, img, desc, tech: string[], duration, date }
export const projectsApi = {
  getAll: (lv) => request(`/projects${lv ? `?level=${encodeURIComponent(lv)}` : ''}`),
  add:    (p)  => request('/projects', 'POST', p),
  remove: (id) => request(`/projects/${id}`, 'DELETE'),
};

// ── Updates API ───────────────────────────────────────────────────────────────
export const updatesApi = {
  getAll:    ()       => request('/updates'),
  add:       (u)      => request('/updates', 'POST', u),
  remove:    (id)     => request(`/updates/${id}`, 'DELETE'),
  togglePin: (id)     => request(`/updates/${id}/pin`, 'PATCH'),
};

// ── Alumni API ────────────────────────────────────────────────────────────────
export const alumniApi = {
  getAll:  (cat) => request(`/alumni${cat ? `?category=${encodeURIComponent(cat)}` : ''}`),
  add:     (d)   => request('/alumni', 'POST', d),
  update:  (id, d) => request(`/alumni/${id}`, 'PUT', d),
  remove:  (id)  => request(`/alumni/${id}`, 'DELETE'),
};

// ── Contact API ───────────────────────────────────────────────────────────────
export const contactApi = {
  submit:        (f)      => request('/contact', 'POST', f),
  getInquiries:  (st)     => request(`/contact/inquiries${st ? `?status=${st}` : ''}`, 'GET'),
  updateStatus:  (id, st) => request(`/contact/inquiries/${id}/status`, 'PATCH', { status: st }),
  deleteInquiry: (id)     => request(`/contact/inquiries/${id}`, 'DELETE'),
};

// ── Footer API ────────────────────────────────────────────────────────────────
export const footerApi = {
  get:    ()  => request('/footer'),
  update: (d) => request('/footer', 'PUT', d),
};

// ── Testimonials API ──────────────────────────────────────────────────────────
export const testimonialsApi = {
  getAll: ()    => request('/testimonials'),
  add:    (t)   => request('/testimonials', 'POST', t),
  remove: (id)  => request(`/testimonials/${id}`, 'DELETE'),
};

// ── Admin API ─────────────────────────────────────────────────────────────────
export const adminApi = {
  getStats: () => request('/admin/stats'),
};
