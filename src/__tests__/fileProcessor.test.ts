import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  classifyMaterial,
  formatFileSize,
  getFileFingerprint,
  isSupportedMaterialFile,
  MAX_EXTRACTED_CHARS,
  processUploadedFile,
} from '../services/fileProcessor';

describe('fileProcessor', () => {
  it('classifies images, videos, audio, PDF, office docs, and code properly', () => {
    expect(classifyMaterial({ name: 'diagram.png', type: 'image/png' })).toMatchObject({
      category: 'image',
      isNativeMultimodal: true,
    });
    expect(classifyMaterial({ name: 'kuliah.mp4', type: 'video/mp4' })).toMatchObject({
      category: 'video',
      isNativeMultimodal: true,
    });
    expect(classifyMaterial({ name: 'podcast.mp3', type: '' })).toMatchObject({
      category: 'audio',
      isNativeMultimodal: true,
      mimeType: 'audio/mpeg',
    });
    expect(classifyMaterial({ name: 'modul.pdf', type: 'application/pdf' })).toMatchObject({
      category: 'pdf',
      isNativeMultimodal: true,
    });
    expect(classifyMaterial({ name: 'slides.pptx', type: '' })).toMatchObject({
      category: 'presentation',
      isNativeMultimodal: false,
    });
    expect(classifyMaterial({ name: 'data.xlsx', type: '' })).toMatchObject({
      category: 'spreadsheet',
      isNativeMultimodal: false,
    });
    expect(classifyMaterial({ name: 'server.ts', type: '' })).toMatchObject({
      category: 'code',
      isNativeMultimodal: false,
    });
  });

  it('extracts slide text cleanly from PPTX archives via lazy JSZip', async () => {
    const zip = new JSZip();
    zip.file(
      'ppt/slides/slide1.xml',
      '<p:sld><a:p><a:t>Hukum Termodinamika Pertama</a:t></a:p></p:sld>'
    );
    const content = await zip.generateAsync({ type: 'arraybuffer' });
    const file = new File([content], 'materi.pptx', {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    });

    const processed = await processUploadedFile(file);
    expect(processed.status).toBe('ready');
    expect(processed.extractedText).toContain('[Slide 1]');
    expect(processed.extractedText).toContain('Hukum Termodinamika Pertama');
  });

  it('sorts XLSX worksheets numerically (sheet2 before sheet10)', async () => {
    const zip = new JSZip();
    zip.file(
      'xl/worksheets/sheet10.xml',
      '<worksheet><sheetData><row><c><is><t>TenthSheet</t></is></c></row></sheetData></worksheet>'
    );
    zip.file(
      'xl/worksheets/sheet2.xml',
      '<worksheet><sheetData><row><c><is><t>SecondSheet</t></is></c></row></sheetData></worksheet>'
    );
    const content = await zip.generateAsync({ type: 'arraybuffer' });
    const file = new File([content], 'tabel.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const processed = await processUploadedFile(file);
    expect(processed.status).toBe('ready');
    const idxSecond = processed.extractedText?.indexOf('SecondSheet') ?? -1;
    const idxTenth = processed.extractedText?.indexOf('TenthSheet') ?? -1;
    expect(idxSecond).toBeGreaterThan(-1);
    expect(idxTenth).toBeGreaterThan(idxSecond);
  });

  it('flags wasTruncated when extracted text exceeds MAX_EXTRACTED_CHARS', async () => {
    const oversized = 'A'.repeat(MAX_EXTRACTED_CHARS + 500);
    const file = new File([oversized], 'panjang.txt', { type: 'text/plain' });

    const processed = await processUploadedFile(file);
    expect(processed.status).toBe('ready');
    expect(processed.wasTruncated).toBe(true);
    expect(processed.originalCharCount).toBe(MAX_EXTRACTED_CHARS + 500);
  });

  it('formats file sizes clearly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('rejects unsupported binary files cleanly and generates deterministic fingerprints', async () => {
    const unsupported = new File(['MZ\x90\x00'], 'installer.exe', {
      type: 'application/octet-stream',
      lastModified: 1700000000000,
    });
    expect(isSupportedMaterialFile(unsupported)).toBe(false);

    const processed = await processUploadedFile(unsupported);
    expect(processed.status).toBe('error');
    expect(processed.errorMessage).toMatch(/belum didukung/i);

    const dup = new File(['MZ\x90\x00'], 'INSTALLER.exe', {
      type: 'application/octet-stream',
      lastModified: 1700000000000,
    });
    expect(getFileFingerprint(unsupported)).toBe(getFileFingerprint(dup));
  });
});
