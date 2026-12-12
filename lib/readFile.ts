// Turns an uploaded PDF or image into plain text, inside the user's browser.
// Heavy libraries are loaded only when needed, so the rest of the app stays fast.

export type Progress = (message: string) => void;

async function ocr(image: Blob | HTMLCanvasElement, say: Progress): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (m: { status: string; progress: number }) =>
      m.status === "recognizing text" && say(`Reading the image... ${Math.round(m.progress * 100)}%`),
  });
  try {
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    await worker.terminate();
  }
}

async function pdfText(blob: Blob, say: Progress): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
  const pages = Math.min(pdf.numPages, 10);

  let text = "";
  for (let i = 1; i <= pages; i++) {
    say(`Reading page ${i} of ${pages}...`);
    const content = await (await pdf.getPage(i)).getTextContent();
    for (const it of content.items as { str: string; hasEOL?: boolean }[]) text += it.str + (it.hasEOL ? "\n" : " ");
    text += "\n";
  }
  if (text.replace(/\s/g, "").length >= 40) return text;

  // Almost no text: probably a scan. Draw the first pages as pictures and read them with OCR.
  let scanned = "";
  for (let i = 1; i <= Math.min(pdf.numPages, 3); i++) {
    say(`This looks like a scan. Reading page ${i}...`);
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
    scanned += (await ocr(canvas, say)) + "\n";
  }
  return scanned;
}

export async function readText(blob: Blob, mime: string, say: Progress): Promise<string> {
  return mime === "application/pdf" ? pdfText(blob, say) : ocr(blob, say);
}
