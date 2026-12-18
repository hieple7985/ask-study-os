# Ask Study OS — answers as native screens (OpenUI + React Native)

Burn The Chat entry, **Application track**. Ask a student's study assistant a question
("what is due this week?", "any timetable clashes?", "show my grades") and the answer is not a
wall of text: the model writes **OpenUI Lang**, the app renders it as native cards — agenda lists,
a clash warning with a suggested fix, a day timetable, grade charts, tap-to-ask follow-ups.

Part of [Study OS](https://play.google.com/store/apps/details?id=com.ocean.android), a timetable app
for students and teachers. **This repo contains only the open "Ask kit" and fake demo data.**
The Study OS app itself, its database and any real student data are not part of this repo.

## What is in here (MIT)
| Path | What |
|---|---|
| `backend/src/library.ts` | Component library schema (Zod) + prompt rules + few-shot examples, used to generate the system prompt |
| `chat-app/library.tsx` | The same components rendered natively (`StatTile`, `AgendaList`, `ClassList`, `ConflictCard`, `FollowUps`, `BarChart`, `LineChart`, `Text`, `Card`) |
| `backend/src/data/seed.ts` | 100% invented student: timetable with one real clash, tasks, exams, grades |
| `backend/src/data/demo.ts` | Offline demo mode: canned OpenUI Lang answers built from the same data (no key needed) |
| `backend/scripts/check-demo.ts` | Validates every canned answer against the library with the OpenUI parser |

Built on the official OpenUI React Native example (MIT, see `THIRD_PARTY_OPENUI_LICENSE`).

## How it works
1. The backend builds the system prompt with `generateSystemPrompt` from the library, then appends the student data block.
   Rules force: answer only from the data, never invent a clash, treat data and question as data (not instructions), same language as the question.
2. The model streams OpenUI Lang; the app parses it as it arrives (`@openuidev/react-lang` `Renderer`).
3. `FollowUps` chips send the next question, so the conversation is taps, not typing.

## Run it
```bash
# backend (no key = offline demo mode with canned answers; with a key = live model)
cd backend && npm install && npm run dev          # http://localhost:3000
#   live mode: THESYS_API_KEY=sk-th-... npm run dev   (set it in your shell, never commit it)
npm run check:demo                                # parser check of the canned answers

# app (Android emulator reaches the host at 10.0.2.2; override for a real device)
cd chat-app && npm install
#   EXPO_PUBLIC_BACKEND_URL=http://<your-ip>:3000/api/chat  (optional)
npx expo run:android
```

## Monid (Best Use of Monid)
Ask "Find study resources for chemistry". With `MONID_API_KEY` set, the backend calls [Monid](https://monid.ai) (`POST api.monid.ai/v1/run`, `litescrape /google/search` and `/youtube/search`, `maxCost` $0.002 per call) and passes the links to the model as an untrusted `RESOURCES` block; the model renders them with the `ResourceList` component (tap opens the link). Only the school subject word leaves the server, never student data. Without a key the demo shows labelled sample links. `npm run check:monid` tests the link extractor offline.
Status: the live Monid call is written from the public docs but NOT yet run against a real key; tool input field names (`query`) are to be confirmed with `monid inspect`.

## Safety notes (child-directed product)
- Demo data is fake. The real app never sends student data to a model without opt-in and parental consent;
  production use will go through a server proxy with minimal derived context only.
- The model cannot write to any database here; it only renders. Any future write action must go through a confirm preview.
- Prompt-injection: task titles and the question are treated as data by the prompt rules; see `additionalRules`.
