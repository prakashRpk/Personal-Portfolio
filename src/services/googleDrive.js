const CLIENT_ID_KEY = 'google_drive_client_id_v1';
const DRIVE_TOKEN_KEY = 'google_drive_token_v1';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const PORTFOLIO_FOLDER_NAME = 'Personal Portfolio';

export function getStoredGoogleClientId() {
  try {
    return (
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      localStorage.getItem(CLIENT_ID_KEY) ||
      ''
    );
  } catch {
    return import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  }
}

export function saveGoogleClientId(clientId) {
  try {
    localStorage.setItem(CLIENT_ID_KEY, clientId.trim());
  } catch {
    // ignore
  }
}

export function getStoredDriveToken() {
  try {
    return sessionStorage.getItem(DRIVE_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveDriveToken(token) {
  try {
    if (token) sessionStorage.setItem(DRIVE_TOKEN_KEY, token);
    else sessionStorage.removeItem(DRIVE_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function extractDriveFileId(url) {
  if (!url) return '';
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (fileMatch?.[1]) return fileMatch[1];
  const idMatch = trimmed.match(/drive\.google\.com\/.*[?&]id=([^&]+)/);
  if (idMatch?.[1]) return idMatch[1];
  const lhMatch = trimmed.match(/lh3\.googleusercontent\.com\/d\/([^/?]+)/);
  if (lhMatch?.[1]) return lhMatch[1];
  return '';
}

export function getDriveFallbackUrl(url) {
  if (!url) return '';
  const lhMatch = url.match(/lh3\.googleusercontent\.com\/d\/([^/?]+)/);
  if (lhMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${lhMatch[1]}&sz=w1600`;
  }
  const driveMatch = url.match(/drive\.google\.com\/.*[?&]id=([^&]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w1600`;
  }
  return '';
}

export function normalizeDriveImageUrl(url) {
  if (!url) return '';
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1600`;
  }
  const idMatch = trimmed.match(/drive\.google\.com\/.*[?&]id=([^&]+)/);
  if (idMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1600`;
  }
  return trimmed;
}

export function requestDriveAccessToken(clientId) {
  return new Promise((resolve, reject) => {
    if (!clientId) {
      reject(new Error('Google OAuth Client ID is required.'));
      return;
    }
    if (!window.google?.accounts?.oauth2) {
      reject(
        new Error('Google Identity script not loaded yet. Please try again.')
      );
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error));
          return;
        }
        saveDriveToken(response.access_token);
        resolve(response.access_token);
      },
    });

    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

async function getOrCreatePortfolioFolder(accessToken) {
  const query = encodeURIComponent(
    `name='${PORTFOLIO_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (searchRes.status === 401) {
    saveDriveToken('');
    throw new Error('Google Drive session expired. Click Reconnect Drive.');
  }

  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files?.[0]?.id) return data.files[0].id;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: PORTFOLIO_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  if (!createRes.ok) return null;
  const created = await createRes.json();
  return created.id || null;
}

export async function uploadImageToGoogleDrive(file, accessToken) {
  if (!file) throw new Error('No file selected.');
  if (!accessToken) throw new Error('Connect Google Drive first.');

  const folderId = await getOrCreatePortfolioFolder(accessToken);
  const isVideo = file.type?.startsWith('video/');

  const metadata = {
    name: `portfolio_${Date.now()}_${file.name}`,
    mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
    ...(folderId ? { parents: [folderId] } : {}),
  };

  const formData = new FormData();
  formData.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  formData.append('file', file);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    }
  );

  if (uploadRes.status === 401) {
    saveDriveToken('');
    throw new Error('Google Drive session expired. Click Reconnect Drive.');
  }

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Drive upload failed: ${errText}`);
  }

  const uploaded = await uploadRes.json();
  const fileId = uploaded.id;

  // Make file viewable so it renders on the public `/` profile
  const permRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }
  );

  if (!permRes.ok) {
    const errText = await permRes.text();
    throw new Error(`Failed to set Drive sharing permission: ${errText}`);
  }

  if (isVideo) {
    return `https://drive.google.com/file/d/${fileId}/preview`;
  }
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
}

export async function listDrivePortfolioMedia(accessToken) {
  if (!accessToken) throw new Error('Connect Google Drive first.');

  const folderId = await getOrCreatePortfolioFolder(accessToken);
  const queryParts = [
    'trashed=false',
    "(mimeType contains 'image/' or mimeType contains 'video/')",
  ];
  if (folderId) {
    queryParts.push(`'${folderId}' in parents`);
  }

  const q = encodeURIComponent(queryParts.join(' and '));
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=60&fields=files(id,name,mimeType,createdTime)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 401) {
    saveDriveToken('');
    throw new Error('Google Drive session expired. Click Reconnect Drive.');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to list Drive gallery: ${errText}`);
  }

  const data = await res.json();
  return (data.files || []).map((f) => {
    const isVideo = f.mimeType?.startsWith('video/');
    return {
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      isVideo,
      thumbUrl: `https://drive.google.com/thumbnail?id=${f.id}&sz=w600`,
      url: isVideo
        ? `https://drive.google.com/file/d/${f.id}/preview`
        : `https://drive.google.com/thumbnail?id=${f.id}&sz=w1600`,
    };
  });
}
