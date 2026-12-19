import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  classifyMaterial,
  formatFileSize,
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

  it('extracts slide text cleanly from PPTX archives', async () => {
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

  it('formats file sizes clearly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
