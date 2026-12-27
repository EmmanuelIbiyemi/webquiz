// This is the function where the passing of the pdf to the ai will be coming to

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB inline limit

function getEnvApiKey() {
  return import.meta.env.VITE_GEMINI_API_KEY?.trim() || '';
}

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
 * Reads a PDF file and sends it to Gemini to generate multiple-choice questions.
 * @param {object} params
 * @param {File} params.file - The uploaded PDF file.
 * @param {number} params.numQuestions - Number of questions to generate.
 * @param {string} [params.apiKey] - Optional Gemini API key override.
 * @param {(stage: string) => void} [params.onStatus] - Optional status callback.
 * @returns {Promise<Array<{id: number, question: string, options: string[], correctIndex: number, explanation: string}>>}
 */
export async function AIprocessing({ file, numQuestions, apiKey, onStatus }) {
  if (!file) {
    throw new Error('Please upload a PDF file first.');
  }
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files are supported.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF file is too large (max 20 MB).');
  }

  const resolvedKey = (apiKey || getEnvApiKey()).trim();
  if (!resolvedKey) {
    throw new Error('Missing VITE_GEMINI_API_KEY in .env file.');
  }

  onStatus?.('Reading PDF document...');
  const base64Pdf = await fileToBase64(file);

  onStatus?.(`Generating ${numQuestions} questions with AI...`);

  const prompt = [
    `Read the attached course PDF carefully and generate exactly ${numQuestions} multiple-choice quiz questions based strictly on its content.`,
    'Rules:',
    `- Return exactly ${numQuestions} questions.`,
    '- Each question must have exactly 4 concise, plausible options.',
    '- Only one option is correct (correctIndex from 0 to 3).',
    '- Cover key concepts across the document rather than repeating the same point.',
    '- Include a brief 1-sentence explanation for the correct answer.',
  ].join('\n');

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(resolvedKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              inline_data: {
                mime_type: 'application/pdf',
                data: base64Pdf,
              },
            },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            questions: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  question: { type: 'STRING' },
                  options: {
                    type: 'ARRAY',
                    items: { type: 'STRING' },
                  },
                  correctIndex: { type: 'INTEGER' },
                  explanation: { type: 'STRING' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    const message = errBody?.error?.message || `AI request failed (${response.status}).`;
    throw new Error(message);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('AI returned an empty response. Please try again.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('AI response was not valid JSON. Please try again.');
  }

  const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
  if (rawQuestions.length === 0) {
    throw new Error('AI could not generate questions from this PDF.');
  }

  return rawQuestions.slice(0, numQuestions).map((item, idx) => {
    const options = Array.isArray(item.options) ? item.options.slice(0, 4).map(String) : [];
    while (options.length < 4) {
      options.push(`Option ${options.length + 1}`);
    }
    const correctIndex =
      Number.isInteger(item.correctIndex) && item.correctIndex >= 0 && item.correctIndex < 4
        ? item.correctIndex
        : 0;

    return {
      id: idx + 1,
      question: String(item.question || `Question ${idx + 1}`),
      options,
      correctIndex,
      explanation: String(item.explanation || ''),
    };
  });
}
