const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://jam40psyuj.execute-api.ap-southeast-2.amazonaws.com';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data;
}

export async function uploadFileToS3(file, folder = 'uploads') {
  const { uploadUrl, s3Key } = await request('/api/upload-url', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type || 'application/octet-stream',
      folder,
    }),
  });

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!putRes.ok) {
    throw new Error('Failed to upload media to S3');
  }
  return s3Key;
}

export async function transcribeMedia(s3Key, language = 'en') {
  const { jobName } = await request('/api/transcribe', {
    method: 'POST',
    body: JSON.stringify({ s3Key, language }),
  });

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    const statusRes = await request(`/api/transcribe/${jobName}`);
    if (statusRes.status === 'COMPLETED') {
      return statusRes.transcript;
    }
    if (statusRes.status === 'FAILED') {
      throw new Error(statusRes.failureReason || 'Transcription failed');
    }
  }
  throw new Error('Transcription timed out');
}

export function generateRecipe(payload) {
  return request('/api/generate-recipe', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function askCookGPT(payload) {
  return request('/api/cookgpt', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchRecipes(favoritesOnly = false) {
  return request(`/api/recipes${favoritesOnly ? '?favorites=true' : ''}`);
}

export function saveRecipe(recipe) {
  return request('/api/recipes', {
    method: 'POST',
    body: JSON.stringify(recipe),
  });
}

export function updateRecipe(recipeId, updates) {
  return request(`/api/recipes/${recipeId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export function deleteRecipe(recipeId) {
  return request(`/api/recipes/${recipeId}`, {
    method: 'DELETE',
  });
}
