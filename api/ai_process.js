const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const MODEL_RESTING_MESSAGE =
  'Model has been working, resting now. Try again in 4min time.';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.error('Missing GEMINI_API_KEY environment variable on the server.');
    return res.status(503).json({ error: MODEL_RESTING_MESSAGE });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const base64Pdf = body?.base64Pdf;
  const numQuestions = Math.max(1, Math.min(50, Number(body?.numQuestions) || 10));

  if (!base64Pdf || typeof base64Pdf !== 'string') {
    return res.status(400).json({ error: 'Missing PDF data.' });
  }

  const prompt = [
    `Read the attached course PDF carefully and generate exactly ${numQuestions} multiple-choice quiz questions based strictly on its content.`,
    'Rules:',
    `- Return exactly ${numQuestions} questions.`,
    '- Each question must have exactly 4 concise, plausible options.',
    '- Only one option is correct (correctIndex from 0 to 3).',
    '- Cover key concepts across the document rather than repeating the same point.',
    '- Include a brief 1-sentence explanation for the correct answer.',
  ].join('\n');

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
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
      console.error('Gemini API error:', response.status, errBody?.error?.message || errBody);
      return res.status(503).json({ error: MODEL_RESTING_MESSAGE });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      console.error('Gemini API returned empty content');
      return res.status(503).json({ error: MODEL_RESTING_MESSAGE });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      console.error('Gemini API returned invalid JSON');
      return res.status(503).json({ error: MODEL_RESTING_MESSAGE });
    }

    const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
    if (rawQuestions.length === 0) {
      console.error('Gemini API returned 0 questions');
      return res.status(503).json({ error: MODEL_RESTING_MESSAGE });
    }

    const questions = rawQuestions.slice(0, numQuestions).map((item, idx) => {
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

    return res.status(200).json({ questions });
  } catch (err) {
    console.error('Server error in /api/ai_process:', err);
    return res.status(503).json({ error: MODEL_RESTING_MESSAGE });
  }
}
