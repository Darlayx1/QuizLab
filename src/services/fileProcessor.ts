import { ACCEPTED_FILE_EXTENSIONS } from '../constants/presets';
import type { MaterialCategory, UploadedMaterial } from '../types/quiz';

const ACCEPTED_EXT_SET = new Set(
  ACCEPTED_FILE_EXTENSIONS.split(',').map((ext) => ext.trim().replace(/^\./, '').toLowerCase())
);

export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB safety ceiling

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'heic', 'heif']);
const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'mpeg', 'mpg', '3gp', 'flv', 'm4v']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'opus', 'wma']);
const CODE_EXTS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp', 'cs',
  'go', 'rs', 'php', 'rb', 'swift', 'kt', 'sql', 'sh', 'bash', 'css', 'scss',
  'html', 'htm', 'json', 'xml', 'yaml', 'yml', 'toml',
]);

const EXT_MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  avi: 'video/x-msvideo',
  mkv: 'video/x-matroska',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  '3gp': 'video/3gpp',
  flv: 'video/x-flv',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  flac: 'audio/flac',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  opus: 'audio/opus',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
};

export const MAX_EXTRACTED_CHARS = 250_000;

export function getFileFingerprint(
  file: Pick<File, 'name' | 'size' | 'lastModified'>
): string {
  return `${file.name.toLowerCase()}::${file.size}::${file.lastModified}`;
}

export function isSupportedMaterialFile(file: Pick<File, 'name' | 'type'>): boolean {
  const ext = getFileExtension(file.name);
  if (ext && ACCEPTED_EXT_SET.has(ext)) {
    return true;
  }
  const mime = (file.type || '').toLowerCase().trim();
  if (!mime) return false;
  if (
    mime.startsWith('image/') ||
    mime.startsWith('video/') ||
    mime.startsWith('audio/') ||
    mime.startsWith('text/')
  ) {
    return true;
  }
  return (
    mime === 'application/pdf' ||
    mime === 'application/json' ||
    mime === 'application/xml' ||
    mime === 'application/rtf' ||
    mime.includes('wordprocessing') ||
    mime.includes('presentation') ||
    mime.includes('spreadsheet') ||
    mime.includes('opendocument')
  );
}

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function resolveMimeType(file: Pick<File, 'name' | 'type'>): string {
  if (file.type && file.type.trim().length > 0) {
    return file.type;
  }
  const ext = getFileExtension(file.name);
  return EXT_MIME_MAP[ext] ?? 'application/octet-stream';
}

export function classifyMaterial(file: Pick<File, 'name' | 'type'>): {
  category: MaterialCategory;
  isNativeMultimodal: boolean;
  mimeType: string;
} {
  const ext = getFileExtension(file.name);
  const mimeType = resolveMimeType(file);

  if (ext === 'svg' || mimeType === 'image/svg+xml') {
    return { category: 'text', isNativeMultimodal: false, mimeType: 'image/svg+xml' };
  }
  if (mimeType.startsWith('image/') || IMAGE_EXTS.has(ext)) {
    return { category: 'image', isNativeMultimodal: true, mimeType };
  }
  if (mimeType.startsWith('video/') || VIDEO_EXTS.has(ext)) {
    return { category: 'video', isNativeMultimodal: true, mimeType };
  }
  if (mimeType.startsWith('audio/') || AUDIO_EXTS.has(ext)) {
    return { category: 'audio', isNativeMultimodal: true, mimeType };
  }
  if (mimeType === 'application/pdf' || ext === 'pdf') {
    return { category: 'pdf', isNativeMultimodal: true, mimeType: 'application/pdf' };
  }
  if (ext === 'pptx' || mimeType.includes('presentation')) {
    return { category: 'presentation', isNativeMultimodal: false, mimeType };
  }
  if (ext === 'xlsx' || ext === 'csv' || ext === 'tsv' || mimeType.includes('spreadsheet')) {
    return { category: 'spreadsheet', isNativeMultimodal: false, mimeType };
  }
  if (ext === 'docx' || ext === 'odt' || ext === 'epub' || ext === 'rtf' || mimeType.includes('wordprocessing')) {
    return { category: 'document', isNativeMultimodal: false, mimeType };
  }
  if (CODE_EXTS.has(ext)) {
    return { category: 'code', isNativeMultimodal: false, mimeType };
  }
  return { category: 'text', isNativeMultimodal: false, mimeType };
}

function stripXmlToText(xml: string): string {
  return xml
    .replace(/<a:br\s*\/>/gi, '\n')
    .replace(/<\/(a:p|p|text:p|row|tr|div|h[1-6]|li)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripRtfToText(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\'[0-9a-fA-F]{2}/g, '')
    .replace(/\\[a-z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function loadJSZip() {
  const mod = await import('jszip');
  return mod.default;
}

async function loadMammoth() {
  const mod = await import('mammoth');
  return mod.default ?? mod;
}

async function extractPptxText(buffer: ArrayBuffer): Promise<string> {
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(buffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
      const numB = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
      return numA - numB;
    });

  const sections: string[] = [];
  for (let i = 0; i < slidePaths.length; i++) {
    const xml = await zip.files[slidePaths[i]].async('string');
    const text = stripXmlToText(xml);
    if (text) {
      sections.push(`[Slide ${i + 1}]\n${text}`);
    }
  }
  return sections.join('\n\n') || '(Tidak ada teks yang ditemukan di presentasi ini)';
}

async function extractXlsxText(buffer: ArrayBuffer): Promise<string> {
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(buffer);
  const sharedStrings: string[] = [];

  const sharedFile = zip.files['xl/sharedStrings.xml'];
  if (sharedFile) {
    const sharedXml = await sharedFile.async('string');
    const siMatches = sharedXml.match(/<si[\s\S]*?<\/si>/gi) ?? [];
    for (const si of siMatches) {
      sharedStrings.push(stripXmlToText(si));
    }
  }

  // Numeric sort so sheet2.xml precedes sheet10.xml
  const sheetPaths = Object.keys(zip.files)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/sheet(\d+)\.xml/i)?.[1] ?? '0', 10);
      const numB = parseInt(b.match(/sheet(\d+)\.xml/i)?.[1] ?? '0', 10);
      return numA - numB;
    });

  const sections: string[] = [];
  for (let i = 0; i < sheetPaths.length; i++) {
    const sheetXml = await zip.files[sheetPaths[i]].async('string');
    const rowMatches = sheetXml.match(/<row[\s\S]*?<\/row>/gi) ?? [];
    const rows: string[] = [];

    for (const rowXml of rowMatches) {
      const cellMatches = rowXml.match(/<c\b[\s\S]*?<\/c>/gi) ?? [];
      const values: string[] = [];
      for (const cellXml of cellMatches) {
        const isShared = /\bt="s"/.test(cellXml);
        const valMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/i);
        const inlineMatch = cellXml.match(/<is>([\s\S]*?)<\/is>/i);
        if (inlineMatch) {
          values.push(stripXmlToText(inlineMatch[1]));
        } else if (valMatch) {
          if (isShared) {
            const idx = parseInt(valMatch[1], 10);
            values.push(sharedStrings[idx] ?? '');
          } else {
            values.push(valMatch[1]);
          }
        }
      }
      if (values.some((v) => v.trim().length > 0)) {
        rows.push(values.join(' | '));
      }
    }

    if (rows.length > 0) {
      sections.push(`[Sheet ${i + 1}]\n${rows.join('\n')}`);
    }
  }

  return sections.join('\n\n') || '(Tidak ada data sel yang ditemukan di spreadsheet ini)';
}

async function extractArchiveDocumentText(buffer: ArrayBuffer): Promise<string> {
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(buffer);
  const contentXml = zip.files['content.xml'];
  if (contentXml) {
    return stripXmlToText(await contentXml.async('string'));
  }
  const htmlFiles = Object.keys(zip.files)
    .filter((name) => /\.(xhtml|html|htm)$/i.test(name))
    .sort();

  const parts: string[] = [];
  for (const path of htmlFiles) {
    const raw = await zip.files[path].async('string');
    const cleaned = stripXmlToText(raw);
    if (cleaned) parts.push(cleaned);
  }
  return parts.join('\n\n');
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca buffer file.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsArrayBuffer(file);
  });
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca teks file.'));
    reader.readAsText(file);
  });
}

export async function processUploadedFile(file: File): Promise<UploadedMaterial> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const { category, isNativeMultimodal, mimeType } = classifyMaterial(file);
  const ext = getFileExtension(file.name);

  if (!isSupportedMaterialFile(file)) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType,
      category,
      isNativeMultimodal: false,
      status: 'error',
      errorMessage: `Format file ${ext ? `".${ext}"` : 'ini'} belum didukung. Gunakan gambar, video, audio, PDF, dokumen Office, atau teks/kode.`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType,
      category,
      isNativeMultimodal: false,
      status: 'error',
      errorMessage: `Ukuran file ${formatFileSize(file.size)} melebihi batas 100 MB. Kompres atau potong file terlebih dahulu.`,
    };
  }

  let previewUrl: string | undefined;
  if (category === 'image') {
    previewUrl = URL.createObjectURL(file);
  }

  if (isNativeMultimodal) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType,
      category,
      previewUrl,
      isNativeMultimodal: true,
      status: 'ready',
    };
  }

  try {
    let extractedText = '';
    if (ext === 'docx') {
      const buffer = await readFileAsArrayBuffer(file);
      const mammoth = await loadMammoth();
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      extractedText = result.value.trim();
    } else if (ext === 'pptx') {
      const buffer = await readFileAsArrayBuffer(file);
      extractedText = await extractPptxText(buffer);
    } else if (ext === 'xlsx') {
      const buffer = await readFileAsArrayBuffer(file);
      extractedText = await extractXlsxText(buffer);
    } else if (ext === 'odt' || ext === 'epub') {
      const buffer = await readFileAsArrayBuffer(file);
      extractedText = await extractArchiveDocumentText(buffer);
    } else if (ext === 'rtf') {
      extractedText = stripRtfToText(await readFileAsText(file));
    } else {
      extractedText = (await readFileAsText(file)).trim();
    }

    if (!extractedText) {
      return {
        id,
        file,
        name: file.name,
        size: file.size,
        mimeType,
        category,
        isNativeMultimodal: false,
        status: 'error',
        errorMessage: 'File tidak memiliki konten teks yang dapat diekstrak.',
      };
    }

    const originalCharCount = extractedText.length;
    let wasTruncated = false;
    if (originalCharCount > MAX_EXTRACTED_CHARS) {
      wasTruncated = true;
      extractedText = `${extractedText.slice(0, MAX_EXTRACTED_CHARS)}\n\n[...konten dipotong untuk batas konteks optimal...]`;
    }

    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType,
      category,
      extractedText,
      wasTruncated,
      originalCharCount,
      isNativeMultimodal: false,
      status: 'ready',
    };
  } catch (err) {
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType,
      category,
      isNativeMultimodal: false,
      status: 'error',
      errorMessage:
        err instanceof Error
          ? `Gagal membaca dokumen: ${err.message}`
          : 'Gagal membaca isi dokumen ini.',
    };
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Gagal mengonversi file ke Base64.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function getCategoryLabel(category: MaterialCategory): string {
  switch (category) {
    case 'image':
      return 'Gambar';
    case 'video':
      return 'Video';
    case 'audio':
      return 'Audio';
    case 'pdf':
      return 'PDF';
    case 'document':
      return 'Dokumen';
    case 'spreadsheet':
      return 'Spreadsheet';
    case 'presentation':
      return 'Presentasi';
    case 'code':
      return 'Kode';
    default:
      return 'Teks';
  }
}
