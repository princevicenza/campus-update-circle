// Browser-only: extracts text from a PDF the student picks. Loaded lazily from event handlers.
export async function pdfToText(file: File, maxChars = 40000): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let out = '';
  for (let i = 1; i <= doc.numPages && out.length < maxChars; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    out += content.items.map(it => ('str' in it ? it.str : '')).join(' ') + '\n';
  }
  return out.replace(/\s+\n/g, '\n').slice(0, maxChars).trim();
}
