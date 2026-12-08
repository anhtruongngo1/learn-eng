export interface ParsedUploadFile {
  fileName: string;
  sizeKb: number;
  kind: 'text' | 'multimodal';
  /** Nội dung chữ đã trích xuất (với .docx, .txt, .md) */
  text?: string;
  /** Dữ liệu base64 gửi trực tiếp cho Gemini (với .pdf, ảnh đề bài) */
  mimeType?: string;
  base64?: string;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function parseExerciseUploadFile(file: File): Promise<ParsedUploadFile> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Dung lượng file quá lớn (tối đa 15 MB). Vui lòng chọn file nhỏ hơn.');
  }

  const name = file.name;
  const lower = name.toLowerCase();
  const sizeKb = Math.max(1, Math.round(file.size / 1024));

  if (lower.endsWith('.doc') && !lower.endsWith('.docx')) {
    throw new Error(
      'File Word định dạng cũ (.doc) chưa hỗ trợ đọc trực tiếp trên trình duyệt. Bạn hãy mở trong Word chọn "Save As → .docx" rồi tải lên lại nhé!'
    );
  }

  // 1. Word .docx -> trích xuất text bằng mammoth ngay trên trình duyệt
  if (lower.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const mammothModule = await import('mammoth');
    const mammoth = mammothModule.default || mammothModule;
    const result = await mammoth.extractRawText({ arrayBuffer });
    const text = (result.value || '').trim();
    if (!text) {
      throw new Error(
        'Không đọc được nội dung chữ trong file .docx này (file có thể trống hoặc chỉ chứa ảnh chụp).'
      );
    }
    return {
      fileName: name,
      sizeKb,
      kind: 'text',
      text,
    };
  }

  // 2. Plain text / Markdown
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const text = (await file.text()).trim();
    if (!text) {
      throw new Error('File văn bản đang trống.');
    }
    return {
      fileName: name,
      sizeKb,
      kind: 'text',
      text,
    };
  }

  // 3. PDF & Images -> gửi trực tiếp multimodal cho Gemini
  const mimeMap: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  };

  const matchedExt = Object.keys(mimeMap).find((ext) => lower.endsWith(ext));
  if (matchedExt) {
    const arrayBuffer = await file.arrayBuffer();
    return {
      fileName: name,
      sizeKb,
      kind: 'multimodal',
      mimeType: file.type || mimeMap[matchedExt],
      base64: arrayBufferToBase64(arrayBuffer),
    };
  }

  throw new Error(
    'Định dạng file chưa hỗ trợ. Vui lòng chọn file .docx, .pdf, .txt, .md hoặc ảnh chụp đề bài (.png, .jpg, .webp).'
  );
}
