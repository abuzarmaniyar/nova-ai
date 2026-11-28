
import { YoutubeTranscript } from 'youtube-transcript';

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

function getVideoId(input) {
  try {
    const url = new URL(input);

    if (url.hostname === 'youtu.be') {
      return url.pathname.slice(1).split('/')[0];
    }

    if (
      url.hostname.endsWith('youtube.com') ||
      url.hostname.endsWith('youtube-nocookie.com')
    ) {
      if (url.pathname === '/watch') {
        return url.searchParams.get('v');
      }

      const parts = url.pathname.split('/').filter(Boolean);

      if (['shorts', 'embed', 'live'].includes(parts[0])) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

function cleanTranscript(items) {
  return items.map((item) => {
    const seconds = Math.max(
      0,
      Math.floor(Number(item.offset || 0) / 1000)
    );

    const stamp =
      `${String(Math.floor(seconds / 60)).padStart(2, '0')}:` +
      `${String(seconds % 60).padStart(2, '0')}`;

    return `[${stamp}] ${String(item.text || '')
      .replace(/\s+/g, ' ')
      .trim()}`;
  })
  .filter(line => !line.endsWith('] '))
  .join('\n')
  .slice(0, 90000);
}

export default async (request) => {
  if (request.method !== 'POST') {
    return json(405, { error: 'Use POST for this endpoint.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return json(503, {
      error: 'Gemini API key is missing. Check Netlify environment variables.'
    });
  }

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return json(400, { error: 'Invalid request body.' });
    }

    const {
      url,
      subject = 'Biology',
      chapter = ''
    } = body;

    const videoId = getVideoId(url || '');

    if (!videoId) {
      return json(400, {
        error: 'Please enter a valid YouTube video URL.'
      });
    }

    if (!['Biology', 'Chemistry', 'Physics'].includes(subject)) {
      return json(400, {
        error: 'Choose Biology, Chemistry or Physics.'
      });
    }

    let captions;

    try {
      captions = await YoutubeTranscript.fetchTranscript(
        videoId,
        { lang: 'en' }
      );
    } catch {
      return json(422, {
        error: 'English captions are unavailable for this video. Please try another lecture or provide its transcript manually.'
      });
    }

    const transcript = cleanTranscript(captions || []);

    if (transcript.length < 250) {
      return json(422, {
        error: 'The transcript is too short or unavailable. Please try another lecture.'
      });
    }

    const model =
      process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';

    const prompt = `
You are Nova AI, a careful NEET study assistant.

Subject: ${subject}
Chapter: ${chapter || 'Infer from lecture'}

Analyze the supplied YouTube lecture transcript.

Requirements:
- Base lecture-specific claims on the transcript.
- Never invent topics that were not taught.
- Separate lecture content from additional NCERT context.
- Clearly identify uncertain or missing information.
- Do not claim guaranteed NEET weightage.
- Include definitions, concepts, formulas, reactions,
  examples, exceptions and comparisons where relevant.
- Preserve transcript timestamps wherever possible.
- Explain everything in original words.
- Avoid long copyrighted textbook passages.

Return valid JSON only, using this structure:

{
  "detectedChapter": "string",
  "overview": "string",
  "estimatedLectureCoverage": "string",
  "topicMap": [
    {
      "topic": "string",
      "priority": "High|Medium|Supporting",
      "timestamp": "MM:SS or Not found",
      "whyImportant": "string"
    }
  ],
  "completeNotes": [
    {
      "heading": "string",
      "points": ["string"]
    }
  ],
  "mustRemember": ["string"],
  "formulasAndReactions": ["string"],
  "diagramChecklist": ["string"],
  "commonConfusions": [
    {
      "confusion": "string",
      "correct": "string"
    }
  ],
  "revisionChecklist": ["string"],
  "practiceQuestions": [
    {
      "question": "string",
      "options": [
        "A. ...",
        "B. ...",
        "C. ...",
        "D. ..."
      ],
      "answer": "A/B/C/D",
      "explanation": "string"
    }
  ],
  "coverageGaps": ["string"],
  "disclaimer": "AI-generated study aid. Verify with current NCERT and official NEET syllabus."
}

Create 8-15 topic map entries and 8-15 practice
questions when the transcript allows.

TRANSCRIPT:
${transcript}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.25,
            responseMimeType: 'application/json'
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API error:', data?.error?.message);

      return json(
        response.status === 429 ? 429 : 502,
        {
          error: data?.error?.message ||
            'Gemini could not process this lecture.'
        }
      );
    }

    const raw = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('') || '';

    if (!raw) {
      return json(502, {
        error: 'Gemini returned no study material. Please try again.'
      });
    }

    let notes;

    try {
      notes = JSON.parse(
        raw.replace(/^```json\s*/i, '')
          .replace(/```$/, '')
          .trim()
      );
    } catch {
      return json(502, {
        error: 'Gemini returned an unreadable result.'
      });
    }

    return json(200, {
      notes,
      videoId,
      transcriptCharacters: transcript.length,
      model
    });

  } catch (error) {
    console.error('Nova AI function error:', error);

    return json(500, {
      error: error?.message || 'Unexpected server error.'
    });
  }
};
    
