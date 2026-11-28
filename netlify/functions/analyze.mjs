import { YoutubeTranscript } from 'youtube-transcript';

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

function getVideoId(input) {
  try {
    const url = new URL(input);
    if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0];
    if (url.hostname.endsWith('youtube.com') || url.hostname.endsWith('youtube-nocookie.com')) {
      if (url.pathname === '/watch') return url.searchParams.get('v');
      const parts = url.pathname.split('/').filter(Boolean);
      if (['shorts', 'embed', 'live'].includes(parts[0])) return parts[1];
    }
  } catch { /* invalid URL */ }
  return null;
}

function cleanTranscript(items) {
  return items.map((item) => {
    const seconds = Math.max(0, Math.floor(item.offset / 1000));
    const stamp = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    return `[${stamp}] ${String(item.text || '').replace(/\s+/g, ' ').trim()}`;
  }).filter((line) => !line.endsWith('] ')).join('\n').slice(0, 90000);
}

export default async (request) => {
  if (request.method !== 'POST') return json(405, { error: 'Use POST for this endpoint.' });
  if (!process.env.GEMINI_API_KEY) return json(503, { error: 'Nova AI is not connected yet. Add GEMINI_API_KEY in Netlify environment variables.' });

  try {
    const { url, subject = 'Biology', chapter = '' } = JSON.parse(request.body || '{}');
    const videoId = getVideoId(url || '');
    if (!videoId) return json(400, { error: 'Please enter a valid YouTube video URL.' });
    if (!['Biology', 'Chemistry', 'Physics'].includes(subject)) return json(400, { error: 'Choose Biology, Chemistry or Physics.' });

    let captions;
    try {
      captions = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
    } catch (e) {
      return json(422, { error: 'We could not access English captions for this video. Try a public lecture with captions, or use a transcript-enabled video. Nova AI does not bypass YouTube restrictions.' });
    }
    const transcript = cleanTranscript(captions || []);
    if (transcript.length < 250) return json(422, { error: 'The video transcript is too short or unavailable. Please try another lecture.' });

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
    const prompt = `You are Nova AI, a careful NEET study assistant for Indian students. Analyze the lecture transcript below and create complete, well-organized chapter notes. Subject: ${subject}. Chapter hint: ${chapter || 'Infer from the lecture'}.\n\nRules:\n- Base lecture-specific claims on the transcript. Do not invent that a topic was taught.\n- Clearly distinguish: (A) covered in lecture, (B) useful NCERT syllabus context that should be cross-checked against the student's current NCERT edition, and (C) uncertain/missing information.\n- Do not claim guaranteed NEET weightage or predict questions. Label priority as High / Medium / Supporting based on conceptual centrality and explicit emphasis, not as official exam weightage.\n- Include definitions, concepts, mechanisms, formulas/reactions, examples, exceptions, comparisons and diagram descriptions where relevant to the subject. For Physics include formula meanings and units; Chemistry include reactions/conditions and trends; Biology include terminology, processes and distinctions.\n- Preserve timestamps from transcript wherever possible in the topic map.\n- Avoid reproducing long copyrighted textbook passages verbatim. Explain in original words.\n- Return valid JSON only, matching this schema: {"detectedChapter":"string","overview":"string","estimatedLectureCoverage":"string","topicMap":[{"topic":"string","priority":"High|Medium|Supporting","timestamp":"MM:SS or Not found","whyImportant":"string"}],"completeNotes":[{"heading":"string","points":["string"]}],"mustRemember":["string"],"formulasAndReactions":["string"],"diagramChecklist":["string"],"commonConfusions":[{"confusion":"string","correct":"string"}],"revisionChecklist":["string"],"practiceQuestions":[{"question":"string","options":["A. ...","B. ...","C. ...","D. ..."],"answer":"A/B/C/D","explanation":"string"}],"coverageGaps":["string"],"disclaimer":"These notes are an AI-generated study aid; verify facts and syllabus coverage with the current NCERT textbook and official NEET syllabus."}. Use empty arrays where not applicable. Create 8-15 topic map items, 8-15 practice questions if transcript allows, and enough notes to cover the actual lecture.\n\nTRANSCRIPT:\n${transcript}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.25, responseMimeType: 'application/json' } })
    });
    const data = await response.json();
    if (!response.ok) return json(response.status === 429 ? 429 : 502, { error: data?.error?.message || 'The AI service could not process this lecture. Please try again later.' });
    const raw = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    let notes;
    try { notes = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/```$/, '').trim()); }
    catch { return json(502, { error: 'The AI returned an unreadable result. Please try again.' }); }
    return json(200, { notes, videoId, transcriptCharacters: transcript.length, model });
  } catch (error) {
    return json(500, { error: error?.message || 'Unexpected server error.' });
  }
};
