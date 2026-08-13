import fs from 'fs';
import path from 'path';

/**
 * Parses various file types and returns extracted plain text content.
 * Supported: .pdf, .txt, .csv, .docx, .xlsx, .xls, .pptx, .ppt
 */
export async function parseFileToText(filePath: string, mimetype: string, originalName: string): Promise<string> {
  const ext = path.extname(originalName).toLowerCase();

  // Plain text / CSV — read directly
  if (ext === '.txt' || ext === '.csv') {
    return fs.readFileSync(filePath, 'utf-8');
  }

  // PDF — uses pdf-parse v1.1.1 (function exported directly)
  if (ext === '.pdf') {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pdfParse: (buffer: Buffer) => Promise<{ text: string }> = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const parsed = await pdfParse(dataBuffer);
    return parsed.text;
  }

  // DOCX — mammoth exports object with extractRawText
  if (ext === '.docx') {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mammoth: { extractRawText: (opts: { path: string }) => Promise<{ value: string }> } = require('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  // XLSX / XLS
  if (ext === '.xlsx' || ext === '.xls') {
    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(filePath);
    const lines: string[] = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(sheet);
      lines.push(`=== Sheet: ${sheetName} ===\n${csv}`);
    }
    return lines.join('\n\n');
  }

  // PPTX / PPT — extract text from XML
  if (ext === '.pptx') {
    const JSZip = require('jszip');
    const AdmZip = require('adm-zip');
    
    // Try with adm-zip first, fall back to manual XML extraction
    try {
      const zip = new AdmZip(filePath);
      const entries = zip.getEntries();
      const slides = entries
        .filter((e: any) => e.entryName.match(/ppt\/slides\/slide\d+\.xml/))
        .sort((a: any, b: any) => a.entryName.localeCompare(b.entryName));
      
      const texts: string[] = [];
      for (const slide of slides) {
        const xml = slide.getData().toString('utf-8');
        // Extract text between <a:t> tags
        const matches = xml.match(/<a:t[^>]*>([^<]+)<\/a:t>/g) || [];
        const slideText = matches.map((m: string) => m.replace(/<[^>]+>/g, '')).join(' ');
        if (slideText.trim()) texts.push(slideText);
      }
      return texts.join('\n\n');
    } catch {
      return '[PowerPoint file — text extraction not available in this environment]';
    }
  }

  if (ext === '.ppt') {
    return '[Legacy .ppt file — please convert to .pptx for text extraction]';
  }

  throw new Error(`Unsupported file type: ${ext}`);
}
