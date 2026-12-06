import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { BookDocument, BookPageData } from '../types/book';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface PdfLoadProgress {
  current: number;
  total: number;
}

const MAX_RENDERED_PAGES = 36;

export async function convertPdfFileToBook(
  file: File,
  onProgress?: (progress: PdfLoadProgress) => void,
): Promise<BookDocument> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  let docTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
  let docAuthor = 'PDF-Dokument';

  try {
    const meta = await pdf.getMetadata();
    const info = meta?.info as Record<string, unknown> | undefined;
    if (info && typeof info.Title === 'string' && info.Title.trim()) {
      docTitle = info.Title.trim();
    }
    if (info && typeof info.Author === 'string' && info.Author.trim()) {
      docAuthor = info.Author.trim();
    }
  } catch {
    // Metadata optional
  }

  const totalToRender = Math.min(pdf.numPages, MAX_RENDERED_PAGES);
  const pages: BookPageData[] = [];
  let coverImageUrl: string | undefined;

  const targetCanvas = document.createElement('canvas');
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  for (let pageNum = 1; pageNum <= totalToRender; pageNum++) {
    onProgress?.({ current: pageNum, total: totalToRender });

    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    // Target ~1360px height for crisp 3D texture legibility
    const scale = Math.min(2.2, 1360 / baseViewport.height);
    const viewport = page.getViewport({ scale });

    targetCanvas.width = Math.round(viewport.width);
    targetCanvas.height = Math.round(viewport.height);

    // Warm paper base before rendering transparent PDF backgrounds
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);

    await page.render({
      canvas: targetCanvas,
      canvasContext: ctx,
      viewport,
    }).promise;

    const dataUrl = targetCanvas.toDataURL('image/jpeg', 0.9);
    if (pageNum === 1) {
      coverImageUrl = dataUrl;
    }

    pages.push({
      id: `pdf-page-${pageNum}`,
      body: '',
      fullPageImageUrl: dataUrl,
    });

    page.cleanup();
  }

  // Ensure even number of pages for clean 3D sheet pairing
  if (pages.length % 2 !== 0) {
    pages.push({
      id: 'pdf-colophon',
      runningHeader: docTitle.toUpperCase(),
      body: '',
      quote: `${pdf.numPages} Seiten · Gebunden im Buchatelier 3D`,
    });
  }

  await loadingTask.destroy();

  return {
    id: `pdf-${Date.now()}`,
    title: docTitle || 'Importiertes PDF',
    subtitle: `${pdf.numPages} Seiten · POV-Leseausgabe`,
    author: docAuthor,
    edition: 'PDF-Ausgabe',
    blurb: `Dieses 3D-Buch wurde direkt aus der Datei „${file.name}“ (${pdf.numPages} Seiten) erzeugt.`,
    coverImageUrl,
    pages,
  };
}
