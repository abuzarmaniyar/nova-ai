# Nova AI — NEET Study Copilot

A deployable React + Netlify starter for turning accessible YouTube lecture captions into NEET chapter notes using the Gemini API.

## What is included
- Responsive dashboard with light/dark themes
- Biology, Chemistry and Physics subject selection
- YouTube URL input and optional chapter hint
- Netlify Function to fetch available English captions and ask Gemini to create structured JSON notes
- Topic map with timestamps and priority labels
- Complete notes, quick revision, diagram checklist, common confusions and practice MCQs
- Save notes in the current browser and export notes as Markdown
- Sample preview so the interface can be explored before API setup

## Important limitations
- This starter only processes captions that can be accessed for the video. It does not download videos, bypass access restrictions, or transcribe arbitrary videos.
- Some videos disable captions, have auto-captions that cannot be fetched, or restrict automated access. Those links will fail with a clear message. An uploaded-audio transcription workflow can be added later, with appropriate rights and consent.
- Saved notes are stored in the visitor's browser only. There is no account system or cloud sync in this starter.
- This is a starter deployment, not yet hardened for a large public launch. Add persistent rate limiting, abuse controls, monitoring, and user accounts before promoting it widely. Do not expose the Gemini API key in frontend code.
- AI notes may contain errors. Students should verify facts, diagrams, and syllabus coverage with the current NCERT books and official NEET syllabus.

## Recommended AI model
The function defaults to `gemini-2.5-flash-lite`, a cost-efficient Gemini model with a free tier listed on Google's official pricing page. Availability, quotas, and pricing can change. Review https://ai.google.dev/gemini-api/docs/pricing before launch. Google notes that free-tier data may be used to improve products; review its terms and privacy implications before processing sensitive data.

## Run locally
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Install Netlify CLI: `npm install -g netlify-cli`.
4. Create a Gemini API key at https://aistudio.google.com/app/apikey.
5. Create a local `.env` file (do not commit it) with:
   ```env
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-2.5-flash-lite
   ```
6. Run `netlify dev` and open the local URL shown by Netlify. The Netlify dev server is needed so `/api/analyze` reaches the function.

## Deploy to Netlify
### Easiest: upload the project through GitHub
1. Extract the ZIP.
2. Create a new GitHub repository and upload all files/folders inside `nova-ai` (not the ZIP itself).
3. In Netlify choose **Add new project → Import an existing project** and connect that repository.
4. Build command: `npm run build`.
5. Publish directory: `dist`.
6. Functions directory: `netlify/functions` (also configured in `netlify.toml`).
7. Deploy the site.
8. In Netlify open **Site configuration → Environment variables** (sometimes shown under **Environment variables**) and add `GEMINI_API_KEY` with your secret key. Add `GEMINI_MODEL` with value `gemini-2.5-flash-lite` if you want to set it explicitly.
9. Trigger a new deploy so the function receives the variables.
10. Open the live site, paste a public YouTube lecture with accessible English captions, and test it.

### Direct deploy
Netlify's manual drag-and-drop deploy generally expects the built output folder. Build locally with `npm install && npm run build`, then drag the generated `dist` folder to Netlify Drop. However, because this project also needs a Netlify Function, linking the repository is the recommended deployment route so the function is deployed with the site.

## Security checklist before launch
- Keep `GEMINI_API_KEY` only in Netlify environment variables.
- Set API usage limits/budget alerts in Google AI Studio / Google Cloud as available.
- Add persistent per-user/IP rate limits and bot protection.
- Add a privacy policy and terms explaining transcript processing, AI limitations, and retention.
- Consider sign-in and cloud storage only when ready to operate a public service.
