// Client helper that encodes the PDF and calls the Vercel serverless function (/api/ai_process)

const MAX_PDF_BYTES = 3 * 1024 * 1024; // ~3 MB raw (~4 MB base64, within Vercel 4.5 MB body limit)
const MODEL_RESTING_MESSAGE =
  'Model has been working, resting now. Try again in 4min time.';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      if (commaIndex === -1) {
        reject(new Error('Failed to encode PDF file.'));
        return;
      }
      resolve(result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read the PDF file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Reads a PDF file and sends it to the /api/ai_process serverless function.
 * @param {object} params
 * @param {File} params.file - The uploaded PDF file.
 * @param {number} params.numQuestions - Number of questions to generate.
 * @param {(stage: string) => void} [params.onStatus] - Optional status callback.
 * @returns {Promise<Array<{id: number, question: string, options: string[], correctIndex: number, explanation: string}>>}
 */
export async function AIprocessing({ file, numQuestions, onStatus }) {
  if (!file) {
    throw new Error('Please upload a PDF file first.');
  }
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files are supported.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF file is too large (max 3 MB for serverless upload).');
  }

  onStatus?.('Reading PDF document...');
  const base64Pdf = await fileToBase64(file);

  onStatus?.(`Generating ${numQuestions} questions with AI...`);

  let response;
  try {
    response = await fetch('/api/ai_process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        base64Pdf,
        numQuestions,
      }),
    });
  } catch {
    throw new Error(MODEL_RESTING_MESSAGE);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !Array.isArray(data?.questions) || data.questions.length === 0) {
    throw new Error(MODEL_RESTING_MESSAGE);
  }

  return data.questions;
}
