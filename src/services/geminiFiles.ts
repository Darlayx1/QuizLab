const GEMINI_UPLOAD_ENDPOINT = 'https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=multipart';
const GEMINI_FILES_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export interface GeminiUploadedFileRef {
  name: string;
  uri: string;
  mimeType: string;
}

interface GeminiFileApiResponse {
  file?: {
    name: string;
    uri: string;
    mimeType: string;
    state?: 'PROCESSING' | 'ACTIVE' | 'FAILED';
    error?: { message?: string };
  };
  name?: string;
  uri?: string;
  mimeType?: string;
  state?: 'PROCESSING' | 'ACTIVE' | 'FAILED';
  error?: { message?: string };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Uploads binary media (video, audio, large PDF/images) directly to Google Gemini Files API
 * using multipart/related so large files don't require base64 expansion in browser memory.
 */
export async function uploadToGeminiFiles(
  file: File,
  mimeType: string,
  apiKey: string,
  onStatus?: (message: string) => void
): Promise<GeminiUploadedFileRef> {
  const boundary = `quizlab_boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metadataJson = JSON.stringify({
    file: {
      displayName: file.name,
    },
  });

  const bodyBlob = new Blob(
    [
      `--${boundary}\r\n`,
      'Content-Type: application/json; charset=UTF-8\r\n\r\n',
      metadataJson,
      `\r\n--${boundary}\r\n`,
      `Content-Type: ${mimeType}\r\n\r\n`,
      file,
      `\r\n--${boundary}--\r\n`,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  onStatus?.(`Mengunggah ${file.name} ke Gemini Files API...`);

  const uploadResponse = await fetch(GEMINI_UPLOAD_ENDPOINT, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey.trim(),
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: bodyBlob,
  });

  if (!uploadResponse.ok) {
    let detail = '';
    try {
      const errData = (await uploadResponse.json()) as { error?: { message?: string } };
      detail = errData.error?.message ?? '';
    } catch {
      detail = await uploadResponse.text().catch(() => '');
    }
    throw new Error(
      `Gagal mengunggah "${file.name}" ke Gemini API (HTTP ${uploadResponse.status})${detail ? `: ${detail}` : ''}`
    );
  }

  const rawData = (await uploadResponse.json()) as GeminiFileApiResponse;
  const fileInfo = rawData.file ?? rawData;

  if (!fileInfo.uri || !fileInfo.name) {
    throw new Error(`Respons unggah file "${file.name}" tidak valid dari Gemini API.`);
  }

  // Wait until media processing finishes (especially required for video & audio)
  let state = fileInfo.state ?? 'ACTIVE';
  let attempts = 0;
  const maxAttempts = 60;

  while (state === 'PROCESSING' && attempts < maxAttempts) {
    attempts += 1;
    onStatus?.(`Memproses media "${file.name}" di server AI (${attempts * 2}d)...`);
    await sleep(2000);

    const pollRes = await fetch(`${GEMINI_FILES_BASE}/${fileInfo.name}`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey.trim(),
      },
    });

    if (!pollRes.ok) {
      throw new Error(`Gagal memeriksa status pemrosesan file "${file.name}" (HTTP ${pollRes.status}).`);
    }

    const pollData = (await pollRes.json()) as GeminiFileApiResponse;
    const polledFile = pollData.file ?? pollData;
    state = polledFile.state ?? 'ACTIVE';

    if (state === 'FAILED') {
      throw new Error(
        `Gemini gagal memproses file media "${file.name}"${polledFile.error?.message ? `: ${polledFile.error.message}` : ''}.`
      );
    }
  }

  if (state !== 'ACTIVE') {
    throw new Error(`Waktu pemrosesan file "${file.name}" habis. Coba gunakan ukuran file yang lebih kecil.`);
  }

  return {
    name: fileInfo.name,
    uri: fileInfo.uri,
    mimeType: fileInfo.mimeType || mimeType,
  };
}

/**
 * Best-effort cleanup of uploaded temporary files on Gemini Files API.
 */
export async function deleteGeminiFile(fileName: string, apiKey: string): Promise<void> {
  try {
    await fetch(`${GEMINI_FILES_BASE}/${fileName}`, {
      method: 'DELETE',
      headers: {
        'x-goog-api-key': apiKey.trim(),
      },
    });
  } catch {
    // Ignore cleanup errors silently
  }
}
