# Complete Business & Technical Plan: AI-Powered Personalized Song Generation Platform

You're planning to build a platform where users share their personal stories, and your application turns those stories into personalized songs using AI.

For example, a user visits your website to create a romantic song for their partner. They provide their names, explain how they met, choose a musical style, and select a mood. Your platform generates personalized lyrics, converts them into a complete song with vocals and music, and delivers the finished audio file.

**My recommendation is to build this as a subscription or pay-per-song SaaS product using Claude for lyrics, an AI music-generation API for audio, and a Node.js backend to orchestrate the entire process.**

I'll break the plan into the following areas:

1. Available AI music-generation platforms and their APIs.
2. The best music-generation provider for your use case.
3. Product features and user journey.
4. Technical architecture using your JavaScript/TypeScript stack.
5. Complete song-generation workflow.
6. Database design using PostgreSQL.
7. Backend API design.
8. Integration with Claude and music-generation APIs.
9. Background jobs, storage, and audio delivery.
10. Pricing, business model, and estimated costs.
11. Development roadmap and deployment strategy.
12. Important legal, copyright, and commercial licensing considerations.

---

## 1. How the platform will work

Let's call the product **SongStory AI** for now. You can choose the actual brand name later.

Imagine a user wants to create a personalized anniversary song.

The user enters:

| Field | Example |
|---|---|
| Your name | Rahul |
| Partner's name | Priya |
| Occasion | Anniversary |
| How you met | We met at college during our first year. |
| Special memory | Our first trip together was to Manali. |
| Preferred genre | Romantic pop |
| Mood | Emotional and heartwarming |
| Language | Hindi |
| Vocal preference | Male vocals |
| Song duration | Approximately 2 minutes |
| Personal message | You make every day of my life special. |

Your platform processes this information through two AI systems.

### Step 1: Generate personalized lyrics

Send the user's information to Claude.

Claude returns structured lyrics containing:

- Song title
- Intro
- Verse 1
- Pre-chorus
- Chorus
- Verse 2
- Bridge
- Final chorus
- Outro

For example, the chorus might be:

> Priya, meri duniya mein tu hi roshni,  
> Tere sang poori hai har ek zindagi.  
> Manali ki yaadein, woh pehli mulaqat,  
> Tere saath khoobsurat hai har din, har raat.

This is only an illustrative example. Your application should generate original lyrics based on the actual information supplied by the user.

### Step 2: Generate the music

Your backend sends the lyrics and musical instructions to an AI music-generation API.

The music provider generates the audio, potentially including:

- Instrumental arrangement
- Vocals
- Melody
- Rhythm
- Song structure
- Background music

The exact capabilities depend on the provider and model.

### Step 3: Process the generated audio

Once the provider finishes generating the song, your platform:

1. Retrieves the generated audio.
2. Saves it to Amazon S3.
3. Generates a secure download URL.
4. Updates the order status.
5. Notifies the user that their song is ready.

### Step 4: Deliver the song

The user sees a result page with:

- Song title
- Audio player
- Play and pause controls
- Download button
- Song lyrics
- Share link
- Option to regenerate the song

You can eventually add personalized cover art, video clips, and downloadable MP3 files.

**The important architectural decision is to treat lyric generation and music generation as separate services.** This allows you to change music providers without redesigning the entire application.

---

# 2. AI music-generation platforms available in the market

For your use case, you need more than a website that generates songs. You need a provider with a usable API, asynchronous generation support, appropriate commercial licensing, and sufficient reliability for a production application.

The following are the main providers worth evaluating.

## 2.1 Comparison of AI music-generation APIs

| Platform | API available? | Full songs with vocals | Custom lyrics | Commercial use | Best use case |
|---|---|---|---|---|---|
| [ElevenLabs Music](https://elevenlabs.io/eleven-music-api) | Yes, official API | Yes | Supports composition plans with lyrics | Yes, subject to plan-specific terms | Personalized songs and music products |
| [Suno](https://suno.com/) | Verify official access; third-party APIs also exist | Yes, through its music-generation service | Custom lyrics are supported by relevant workflows | Requires careful review of current rights and terms | Complete AI-generated songs |
| [Udio](https://www.udio.com/) | Check current official availability | Yes, through its music-generation service | Supports song creation workflows | Review current licensing terms | AI song creation |
| [Mubert](https://mubert.com/api) | Yes, official API | Primarily instrumental; vocals may require a custom plan | Not the best fit for lyric-led songs | Commercial licensing available under applicable plans | Background music, soundtracks, and jingles |
| [Stability AI — Stable Audio](https://stableaudio.com/) | Check current API access and model availability | Primarily instrumental music and audio generation | Not my first choice for complete vocal songs | Subject to the relevant API license and terms | Instrumentals and background tracks |

The table distinguishes music-generation products from their developer APIs. That distinction matters: being able to generate a song on a website does not necessarily mean you can call the same model through an officially supported API.

For example, Udio's published help documentation states that it did not offer a public API at the time that page was published. Check its current developer offering before planning around it. [Udio Help Center](https://help.udio.com/en/articles/10756277-udio-public-api?utm_source=chatgpt.com)

### My top recommendation: ElevenLabs Music

Website: https://elevenlabs.io/eleven-music-api

Documentation: https://elevenlabs.io/docs/api-reference/music/compose

ElevenLabs is the first provider I would evaluate for your product because its official Music API supports generating music from prompts or structured composition plans.

Its documented capabilities include:

- Full music generation from text prompts.
- Structured song composition.
- Section-level control over a song's structure.
- Vocal and instrumental generation.
- Multiple music models.
- Audio generation through an HTTP API.
- Audio formats including MP3 and WAV.

Its API supports music lengths from 3 seconds to 10 minutes, depending on the request and selected workflow. The structured composition approach is particularly useful when you already have lyrics generated by Claude. [ElevenLabs](https://elevenlabs.io/docs/api-reference/music/compose?utm_source=chatgpt.com)

For example, you could send a composition plan like this:

```json
{
  "model_id": "music_v2_5",
  "composition_plan": {
    "positive_global_styles": [
      "romantic pop",
      "acoustic guitar",
      "emotional",
      "warm male vocals"
    ],
    "sections": [
      {
        "section_name": "Verse 1",
        "duration_ms": 25000,
        "lines": [
          "The first lyrics generated by Claude",
          "The second line generated by Claude"
        ],
        "positive_local_styles": [
          "soft acoustic guitar",
          "intimate vocals"
        ]
      },
      {
        "section_name": "Chorus",
        "duration_ms": 30000,
        "lines": [
          "The personalized chorus",
          "The next chorus line"
        ],
        "positive_local_styles": [
          "full romantic pop arrangement",
          "emotional vocals"
        ]
      }
    ]
  }
}
```

This is an illustrative request structure, not a complete production-ready payload. You would need to include all required fields and validate the supported composition-plan schema against the current API documentation.

**Important:** Before committing to ElevenLabs, test the exact experience you intend to sell. In particular, verify Hindi and other Indian-language pronunciation, singing quality, the ability to reproduce supplied lyrics, and the degree of control over male and female vocals. Multilingual support does not guarantee equally good singing quality in every language.

Also review the current music terms and API pricing for your intended use. ElevenLabs advertises broad commercial-use rights for paid plans, but certain uses and rights are subject to plan-specific conditions. [ElevenLabs](https://elevenlabs.io/eleven-music-api?utm_source=chatgpt.com)

### What about Suno?

Website: https://suno.com/

Suno is worth benchmarking because its core product is designed around generating complete songs rather than only instrumental soundtracks.

However, there is an important integration distinction:

- **Official API access:** Confirm directly with Suno whether it offers an API and commercial integration terms suitable for your business.
- **Third-party API services:** Some providers offer endpoints that expose Suno-based generation workflows.
- **Commercial reliability:** An unofficial integration introduces additional dependency and licensing risks.

Do not assume that a third-party API provider is affiliated with Suno or that access to its generation model grants you rights to redistribute the resulting songs.

For a production SaaS, I would not make an unofficial integration your only music-generation option.

### What about Mubert?

Website: https://mubert.com/api

Mubert has an official developer API and offers text-to-music generation, streaming, and licensing options.

Its documented plans include generation quotas and commercial-use features. However, the standard API is oriented primarily toward background music and soundtracks. Custom vocal functionality is listed among options available through its custom offerings. [mubert.com](https://mubert.com/api/docs?utm_source=chatgpt.com)

I would consider Mubert if you later want to offer:

- Instrumental versions of personalized songs.
- Background music for personalized videos.
- Short musical greetings and jingles.
- Additional soundtracks for social media content.

I would not select it as the primary provider for a product whose main promise is a fully sung, personalized song.

---

## 2.2 The architecture I would choose

For your first version, I recommend the following stack:

| Component | Technology | Purpose |
|---|---|---|
| Frontend | Next.js + TypeScript | User-facing application |
| UI styling | Tailwind CSS | Responsive interface |
| Authentication | Auth.js or a managed auth provider | User accounts and sessions |
| Backend | Node.js + TypeScript + NestJS or Express | API and business logic |
| Lyrics generation | Claude API | Personalized lyrics |
| Music generation | ElevenLabs Music API | Generate songs with vocals |
| Database | PostgreSQL | Users, orders, lyrics, jobs, payments |
| ORM | Prisma or Drizzle | Database access |
| Background jobs | BullMQ + Redis | Asynchronous song generation |
| Audio storage | Amazon S3 | Store completed audio files |
| CDN | Amazon CloudFront | Deliver audio efficiently |
| Payments | Razorpay for India; Stripe where supported | Payments and refunds |
| Email | Amazon SES or Resend | Order updates and delivery |
| Deployment | AWS ECS/Fargate or another Node-compatible host | Run backend workers and API |
| Monitoring | Sentry plus structured application logs | Error tracking and operational visibility |

You already work with JavaScript, TypeScript, Node.js, PostgreSQL, and AWS, so this architecture should be familiar.

I would use PostgreSQL rather than MongoDB for the first version because orders, payments, generation jobs, and refunds have clear relationships and benefit from relational constraints.

Redis is useful for job processing, but it is not your permanent source of truth. Keep order and generation state in PostgreSQL.

### High-level system architecture

```text
                  USER
                    |
                    v
             Next.js Frontend
                    |
                    v
              Node.js API
                    |
          +---------+---------+
          |                   |
          v                   v
    PostgreSQL           Payment Gateway
          |
          v
     BullMQ + Redis
          |
          v
      Song Worker
          |
          +-----------------------+
          |                       |
          v                       v
      Claude API            Music API
    Generate Lyrics       Generate Song
          |                       |
          +-----------+-----------+
                      |
                      v
                Amazon S3
               Store Audio
                      |
                      v
               CloudFront CDN
                      |
                      v
             Download / Playback
                      |
                      v
                User Email
```

**Key design principle:** Do not make the user's browser wait for the entire song-generation process. Song generation is an asynchronous job, not a normal request-response operation.

The frontend should receive a job ID, show progress, and retrieve the completed song when it is ready.

---

# 3. Product features and user journey

I would divide the product into three releases rather than attempting to build everything at once.

## Phase 1: MVP

Your first release should do one thing exceptionally well: generate a personalized song and deliver it reliably.

### Feature 1: Song creation form

Build a multi-step form instead of displaying 15 fields on one screen.

**Step 1 — Occasion**

Allow the user to select:

- Birthday
- Anniversary
- Wedding
- Proposal
- Valentine's Day
- Friendship
- Family
- Memorial
- Just because

**Step 2 — Personal details**

Ask for:

- Your name
- Recipient's name
- Relationship
- How you met
- Special memories
- Important dates, if relevant
- Personal message

Make the story field required, but allow the user to skip optional details.

**Step 3 — Music preferences**

Provide selectable cards for:

| Preference | Options |
|---|---|
| Genre | Pop, Bollywood-inspired, acoustic, rock, hip-hop, country, indie |
| Mood | Romantic, happy, emotional, nostalgic, energetic |
| Language | Hindi, English, Hinglish, and other languages supported by your chosen provider |
| Vocals | Male, female, duet, instrumental |
| Duration | Short, standard, extended |

Do not promise every combination until you have tested it with your music provider.

For example, Hindi lyrics with female vocals and a specific musical genre may work differently from English lyrics with male vocals.

**Step 4 — Preview lyrics**

Before spending money on music generation, show the user the lyrics.

Let them:

- Edit the lyrics.
- Request a rewrite.
- Correct names or dates.
- Approve the final lyrics.

This is a useful product feature because audio generation is generally more expensive than text generation, and the user may want to correct a personal detail before the song is produced.

You can include one lyric revision in the purchase price and charge for additional revisions if necessary.

**Step 5 — Generate the song**

Once the user approves the lyrics, start music generation.

Display a progress screen with stages such as:

1. Preparing your song.
2. Composing the music.
3. Generating vocals.
4. Finalizing your audio.
5. Your song is ready.

These stages should reflect actual job states wherever possible. Do not display a precise percentage unless the provider exposes meaningful progress data.

### Feature 2: Song result page

Each completed song should have a permanent record in the user's account.

The result page should contain:

- Song title.
- Song lyrics.
- Audio player.
- Download button.
- Shareable link.
- Generation date.
- Option to regenerate the song.
- Option to report a generation problem.

For sharing, create a public link only when the user explicitly chooses to share the song.

Personal songs can contain sensitive information, so they should not automatically be publicly accessible.

### Feature 3: User dashboard

Users should be able to:

- View their previous songs.
- Play or download songs.
- See pending generations.
- Retry failed generations where appropriate.
- Manage their account.
- Review purchases and remaining credits.

### Feature 4: Admin dashboard

Build a separate administrative interface for your team.

It should show:

- Total users.
- Total orders.
- Revenue.
- Songs generated.
- Generation success rate.
- Failed jobs.
- Average generation time.
- Provider API costs.
- Refunds.
- Cost per completed song.

The ability to inspect failed jobs and provider costs will be particularly important once users start paying.

---

# 4. Technical architecture in detail

I recommend a modular monolith initially, with separate API and worker processes.

You do not need microservices for the MVP. A well-structured Node.js application can handle the entire workflow.

### Suggested project structure

```text
songstory-ai/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   │   ├── create-song/
│   │   │   ├── songs/
│   │   │   ├── dashboard/
│   │   │   └── checkout/
│   │   └── components/
│   │
│   ├── api/
│   │   └── src/
│   │       ├── modules/
│   │       │   ├── auth/
│   │       │   ├── users/
│   │       │   ├── songs/
│   │       │   ├── lyrics/
│   │       │   ├── payments/
│   │       │   ├── music/
│   │       │   ├── notifications/
│   │       │   └── admin/
│   │       ├── providers/
│   │       │   ├── claude.provider.ts
│   │       │   └── music/
│   │       │       ├── music.provider.ts
│   │       │       └── elevenlabs.provider.ts
│   │       └── main.ts
│   │
│   └── worker/
│       └── src/
│           ├── jobs/
│           ├── processors/
│           └── main.ts/
│
├── packages/
│   ├── database/
│   ├── shared-types/
│   └── validation/
│
├── prisma/
│   └── schema.prisma
│
├── package.json
└── README.md
```

This is a suggested structure, not a requirement to create every directory immediately.

The important part is separating the music-provider integration from the rest of your business logic.

For example, the song service should not need to know whether the underlying music provider is ElevenLabs or another API.

### Use a provider abstraction

Create a common interface for music generation.

```typescript
export interface MusicGenerationInput {
  lyrics: string;
  genre: string;
  mood: string;
  language: string;
  vocalPreference: "male" | "female" | "duet" | "instrumental";
  durationSeconds: number;
}

export interface MusicGenerationResult {
  provider: string;
  providerJobId: string;
  status: "queued" | "processing" | "completed" | "failed";
  audioUrl?: string;
}

export interface MusicProvider {
  generate(
    input: MusicGenerationInput
  ): Promise<MusicGenerationResult>;

  getStatus(
    providerJobId: string
  ): Promise<MusicGenerationResult>;
}
```

You will need to adapt this interface to the actual provider's capabilities.

For example, ElevenLabs Music can return audio directly from its composition endpoint rather than requiring the same asynchronous job-polling workflow as another provider. Your adapter should hide those differences.

**Why this matters:** If the provider changes its pricing, quality, availability, or commercial terms, you can replace the integration without rewriting the song creation, payment, and dashboard modules.

---

# 5. Claude API integration: Generate personalized lyrics

Claude should be responsible for transforming the user's story into structured lyrics.

Do not simply concatenate the user's form values into a sentence and ask Claude to write a song. Define a clear songwriting process.

## 5.1 Create a structured prompt

Your backend should send Claude:

- Names and relationship.
- The user's story.
- Key memories.
- Occasion.
- Preferred genre.
- Mood.
- Language.
- Desired song duration.
- Any specific phrases the user wants included.

Ask Claude to produce structured JSON rather than an unstructured block of text.

For example:

```json
{
  "title": "Our First Summer",
  "language": "en",
  "genre": "romantic pop",
  "mood": "warm and emotional",
  "sections": [
    {
      "type": "verse",
      "lyrics": [
        "We met beneath the summer sky",
        "A little hello, a reason why"
      ]
    },
    {
      "type": "chorus",
      "lyrics": [
        "Every road leads back to you",
        "Every dream feels bright and new"
      ]
    },
    {
      "type": "verse",
      "lyrics": [
        "Our favorite memories still remain",
        "Like sunlight dancing after rain"
      ]
    },
    {
      "type": "bridge",
      "lyrics": [
        "Through every season, near or far",
        "You will always be my favorite star"
      ]
    }
  ]
}
```

The lyrics are illustrative. The actual output should use the user's story rather than generic phrases.

Your backend should validate the returned structure before saving it.

### Suggested songwriting instructions

Include these requirements in your system prompt:

1. Create original lyrics based on the supplied story.
2. Preserve names, dates, and important facts accurately.
3. Do not invent important relationship events.
4. Prefer natural, singable language.
5. Match the selected language and mood.
6. Follow the requested musical style without copying a particular song.
7. Produce a coherent song with a memorable chorus.
8. Avoid unnecessary repetition.
9. Do not include instructions to the music model inside the sung lyrics.
10. Return valid JSON matching the specified schema.

For language selection, decide how you will handle Hinglish. A user may want Hindi lyrics written in Devanagari, Romanized Hindi, or a mixture of Hindi and English. Make this an explicit choice rather than leaving it to the model's interpretation.

## 5.2 TypeScript implementation

Install the Anthropic SDK:

```bash
npm install @anthropic-ai/sdk zod
```

Claude's official TypeScript SDK supports the Messages API. See the [official SDK documentation](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript). [Claude Platform](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript?utm_source=chatgpt.com)

Example implementation:

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const LyricsSchema = z.object({
  title: z.string(),
  language: z.string(),
  genre: z.string(),
  mood: z.string(),
  sections: z.array(
    z.object({
      type: z.enum([
        "intro",
        "verse",
        "pre_chorus",
        "chorus",
        "bridge",
        "outro",
      ]),
      lyrics: z.array(z.string()),
    })
  ),
});

type Lyrics = z.infer<typeof LyricsSchema>;

interface SongStory {
  name: string;
  recipientName: string;
  occasion: string;
  story: string;
  memories: string[];
  genre: string;
  mood: string;
  language: string;
}

export async function generateLyrics(
  input: SongStory
): Promise<Lyrics> {
  const response = await anthropic.messages.create({
    model: process.env.CLAUDE_MODEL!,
    max_tokens: 2000,

    system: `
      You are a professional songwriter.

      Write original, emotionally engaging, singable lyrics
      based on the user's story.

      Preserve the supplied names and facts.
      Do not invent significant personal events.
      Match the requested language, mood, and genre.
      Do not imitate a specific artist or copy existing songs.

      Return only valid JSON with these fields:
      title, language, genre, mood, sections.

      Each section must contain a type and an array of lyric lines.
    `,

    messages: [
      {
        role: "user",
        content: JSON.stringify(input),
      },
    ],
  });

  const textBlock = response.content.find(
    (block) => block.type === "text"
  );

  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Claude did not return lyrics");
  }

  const parsed: unknown = JSON.parse(textBlock.text);

  return LyricsSchema.parse(parsed);
}
```

This is a starting implementation. For production, consider using Claude's supported structured-output functionality where available, or add a carefully bounded repair step when JSON parsing fails.

Also:

- Validate form data before sending it to Claude.
- Limit the length of user stories.
- Handle rate limits and API timeouts.
- Avoid logging entire personal stories unnecessarily.
- Use an explicit model configured for your environment.
- Keep API keys on the server.

Do not assume a particular model identifier will remain valid indefinitely. Configure the model using an environment variable and verify the currently available models in the [Claude API documentation](https://platform.claude.com/docs/en/api/messages/create). [Claude Platform](https://platform.claude.com/docs/en/api/messages/create?utm_source=chatgpt.com)

---

# 6. Generate the song using the music API

After Claude generates the lyrics, your backend should transform them into a composition plan or music prompt.

I recommend keeping two representations:

**Lyrics representation**

The actual words the user has approved.

**Music-generation representation**

The lyrics plus the musical instructions required by the provider.

For example:

```typescript
interface SongComposition {
  title: string;
  lyrics: string;
  genre: string;
  mood: string;
  language: string;
  vocalPreference: "male" | "female" | "duet" | "instrumental";
  durationSeconds: number;
}
```

A prompt builder can create instructions such as:

```typescript
export function buildMusicPrompt(
  song: SongComposition
): string {
  return `
Create an original, personalized song.

Genre: ${song.genre}
Mood: ${song.mood}
Language: ${song.language}
Vocal preference: ${song.vocalPreference}
Approximate duration: ${song.durationSeconds} seconds

Use the supplied lyrics as the intended song lyrics.
Preserve the names and personal details.
Use a clear verse and chorus structure.
Create a polished musical arrangement.

Do not imitate a specific artist or existing song.

Lyrics:
${song.lyrics}
`;
}
```

This prompt is appropriate for providers that accept a text prompt. For providers that support structured composition plans, prefer their documented section-level controls when you need better control over the arrangement.

**One important limitation:** Asking a model to use the exact lyrics does not guarantee that every word will be sung correctly. Test the provider's lyric adherence and name pronunciation before selling the service.

## 6.1 Example ElevenLabs integration

ElevenLabs provides a documented endpoint at `POST /v1/music` for composition. Its response contains the generated audio rather than a universal job object, so your integration must handle the actual response format. [ElevenLabs](https://elevenlabs.io/docs/api-reference/music/compose?utm_source=chatgpt.com)

A simplified Node.js implementation using a text prompt looks like this:

```typescript
export async function generateMusic(
  prompt: string,
  durationSeconds: number
): Promise<Buffer> {
  const response = await fetch(
    "https://api.elevenlabs.io/v1/music",
    {
      method: "POST",

      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        prompt,
        music_length_ms: durationSeconds * 1000,
        model_id: process.env.ELEVENLABS_MUSIC_MODEL!,
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();

    throw new Error(
      `Music generation failed: ${response.status} ${errorBody}`
    );
  }

  const audio = await response.arrayBuffer();

  return Buffer.from(audio);
}
```

This example uses the documented prompt-based endpoint. It does not demonstrate the structured `composition_plan` workflow; implement that separately using the current API schema.

For production, avoid buffering arbitrarily large audio files in memory. Stream the response to storage where practical, set request timeouts, enforce size limits, and handle provider-specific errors.

### A crucial product decision: music generation should happen after payment

I would normally structure the paid workflow as:

1. User enters personal details.
2. Claude generates lyrics.
3. User previews and approves the lyrics.
4. User pays for the song.
5. Your worker generates the audio.
6. Your backend stores and delivers the song.

If your product is designed around free previews, you can allow a limited lyric preview before checkout. Avoid generating full audio for anonymous users without a clear quota or payment policy.

---

# 7. PostgreSQL database design

I would start with six core tables:

1. `users`
2. `songs`
3. `song_lyrics`
4. `generation_jobs`
5. `payments`
6. `song_assets`

You can add subscriptions, credits, and audit logs when needed.

## 7.1 Entity relationships

```text
users
  |
  | 1:N
  v
songs
  |
  +----------> song_lyrics
  |
  +----------> generation_jobs
  |
  +----------> song_assets
  |
  +----------> payments
```

One user can create multiple songs. A song can have multiple lyric revisions and generation attempts.

## 7.2 Suggested Prisma schema

```prisma
enum SongStatus {
  DRAFT
  LYRICS_GENERATED
  AWAITING_PAYMENT
  QUEUED
  GENERATING
  COMPLETED
  FAILED
  CANCELLED
}

enum GenerationStatus {
  QUEUED
  PROCESSING
  COMPLETED
  FAILED
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  REFUNDED
}

model User {
  id        String   @id @default(uuid()) @db.Uuid
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())

  songs     Song[]
}

model Song {
  id              String     @id @default(uuid()) @db.Uuid
  userId          String     @db.Uuid

  title           String?
  recipientName   String
  occasion        String
  story           String

  genre           String
  mood            String
  language        String
  vocalPreference String
  durationSeconds Int?

  status          SongStatus @default(DRAFT)

  createdAt       DateTime   @default(now())
  updatedAt       DateTime   @updatedAt

  user            User             @relation(
    fields: [userId],
    references: [id]
  )

  lyrics          SongLyrics[]
  jobs            GenerationJob[]
  assets          SongAsset[]
  payments        Payment[]

  @@index([userId, createdAt])
  @@index([status, createdAt])
}

model SongLyrics {
  id        String   @id @default(uuid()) @db.Uuid
  songId    String   @db.Uuid
  version   Int
  content   Json
  approved  Boolean  @default(false)
  createdAt DateTime @default(now())

  song      Song     @relation(
    fields: [songId],
    references: [id]
  )

  @@unique([songId, version])
}

model GenerationJob {
  id                String           @id @default(uuid()) @db.Uuid
  songId            String           @db.Uuid

  provider          String
  providerJobId     String?

  status            GenerationStatus @default(QUEUED)
  attempt           Int              @default(0)

  errorCode         String?
  errorMessage      String?

  startedAt         DateTime?
  completedAt       DateTime?
  createdAt         DateTime         @default(now())

  song              Song             @relation(
    fields: [songId],
    references: [id]
  )

  @@index([songId, createdAt])
  @@index([status, createdAt])
  @@unique([provider, providerJobId])
}

model SongAsset {
  id        String   @id @default(uuid()) @db.Uuid
  songId    String   @db.Uuid

  assetType String
  storageKey String
  mimeType  String?
  sizeBytes BigInt?

  createdAt DateTime @default(now())

  song      Song     @relation(
    fields: [songId],
    references: [id]
  )

  @@index([songId])
}

model Payment {
  id                String        @id @default(uuid()) @db.Uuid
  songId            String        @db.Uuid

  provider           String
  providerPaymentId  String?

  amountMinor        Int
  currency           String        @default("INR")
  status             PaymentStatus @default(PENDING)

  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt

  song               Song          @relation(
    fields: [songId],
    references: [id]
  )

  @@index([songId, status])
  @@unique([provider, providerPaymentId])
}
```

### Production considerations

This schema is a starting point, not a complete billing or security implementation.

Before production:

- Make the payment provider's transaction identifiers unique and handle nullable identifiers appropriately.
- Verify payment webhooks cryptographically.
- Make webhook processing idempotent.
- Store generated audio in S3 rather than PostgreSQL.
- Keep provider errors separate from user-facing error messages.
- Add a ledger if you implement prepaid credits.
- Add retention policies for personal stories and generated assets.
- Add appropriate deletion and account-export workflows.

For privacy, I would also consider storing personal story details separately from the long-lived song record. That makes it easier to delete sensitive inputs while retaining non-sensitive order information where legally permitted.

---

# 8. Backend API design

Your frontend should communicate with your own backend rather than calling Claude or ElevenLabs directly.

Here is the API surface I would build.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/songs` | Create a song draft |
| `POST` | `/api/songs/:id/lyrics` | Generate or regenerate lyrics |
| `GET` | `/api/songs/:id/lyrics` | Retrieve lyric versions |
| `PATCH` | `/api/songs/:id/lyrics/:version` | Edit lyrics |
| `POST` | `/api/songs/:id/lyrics/approve` | Approve a lyric version |
| `POST` | `/api/songs/:id/checkout` | Start payment |
| `GET` | `/api/songs/:id` | Retrieve song status |
| `POST` | `/api/songs/:id/regenerate` | Request a new version |
| `GET` | `/api/songs/:id/download` | Obtain a secure download URL |
| `GET` | `/api/users/me/songs` | List the user's songs |
| `POST` | `/api/webhooks/payments` | Process payment notifications |
| `POST` | `/api/webhooks/music` | Process provider callbacks, if supported |

### Example: Create a song

Request:

```http
POST /api/songs
Content-Type: application/json
Authorization: Bearer <token>
```

```json
{
  "recipientName": "Priya",
  "occasion": "anniversary",
  "story": "We met in college and took our first trip to Manali.",
  "genre": "romantic pop",
  "mood": "emotional",
  "language": "Hindi",
  "vocalPreference": "male",
  "durationSeconds": 120
}
```

Response:

```json
{
  "id": "song_123",
  "status": "DRAFT",
  "message": "Your song draft has been created."
}
```

The ID is illustrative. In a real implementation, use your database's actual UUID.

### Example: Start generation

After the user approves the lyrics and the payment is verified:

```http
POST /api/songs/song_123/regenerate
Authorization: Bearer <token>
```

For a first-generation endpoint, you might instead use `/api/songs/:id/generate`. Keep regeneration and initial generation separate if they have different pricing or credit rules.

Response:

```json
{
  "songId": "song_123",
  "jobId": "job_456",
  "status": "QUEUED"
}
```

The frontend can then poll:

```http
GET /api/songs/song_123
```

Or use Server-Sent Events (SSE) to receive status updates.

For an MVP, polling every few seconds is perfectly reasonable. SSE is useful if you want a smoother experience without repeated requests.

**Security rule:** Every song endpoint must verify that the authenticated user owns the requested song. Knowing a song ID must never be sufficient to access another person's song or download URL.

---

# 9. Background jobs and reliable generation

This is one of the most important parts of the application.

Generating a song can take much longer than an ordinary HTTP request. Your API should not remain open until the audio is ready.

Use BullMQ and Redis to process jobs independently.

## 9.1 Generation workflow

```text
Payment confirmed
       |
       v
Create generation job
       |
       v
BullMQ queue
       |
       v
Worker picks up job
       |
       v
Load approved lyrics
       |
       v
Call music provider
       |
       v
Wait for result / receive callback
       |
       v
Store audio in S3
       |
       v
Update database to COMPLETED
       |
       v
Send email notification
```

For a provider that returns audio synchronously, the worker waits for the API response and streams the result into S3.

For a provider that supports asynchronous generation, the worker can submit the request, save the provider's job ID, and then wait for a callback or poll for completion.

### Example BullMQ worker

```typescript
import { Worker } from "bullmq";

const worker = new Worker(
  "song-generation",
  async (job) => {
    const { songId, generationJobId } = job.data;

    // 1. Load the song and approved lyrics.
    // 2. Verify payment or available credits.
    // 3. Update generation status.
    // 4. Generate audio through the provider adapter.
    // 5. Store the audio in S3.
    // 6. Update the song and job records.
    // 7. Queue a delivery notification.

    console.log("Processing song", songId);
    console.log("Generation job", generationJobId);
  },
  {
    connection: redisConnection,
    concurrency: 3,
  }
);
```

This is a skeleton. The actual implementation needs database transactions, provider integration, storage, and error handling.

### Important reliability rules

**1. Use idempotency**

A payment webhook can be delivered more than once. A worker can restart after an interruption. Neither should accidentally trigger duplicate paid generations.

Use a unique generation identifier and enforce the appropriate database constraints.

**2. Avoid blind retries**

A network timeout does not necessarily mean the provider failed to generate the song. If the provider accepted the request, retrying immediately could create and charge for another song.

Before retrying, check the provider's job status when possible.

**3. Retry transient failures**

Examples include temporary rate limits, network failures, and provider outages.

Use exponential backoff with a maximum number of attempts.

**4. Handle permanent failures differently**

Invalid requests, unsupported languages, and rejected prompts may need user intervention rather than repeated retries.

**5. Use a dead-letter workflow**

After repeated failures, mark the job as failed and expose it in the admin dashboard.

If the customer has paid, offer a safe retry or refund according to your policy.

**6. Limit concurrency**

Music APIs may enforce request limits. Start with a small number of concurrent jobs, monitor provider latency, and increase concurrency only when your API limits and budget permit.

**7. Reconcile stale jobs**

Run a scheduled process that finds jobs stuck in `PROCESSING` beyond a reasonable timeout. Check the provider's actual status before deciding whether to retry or mark the job as failed.

These measures will save you from many production issues.

---

# 10. Amazon S3 storage and audio delivery

Do not store audio files as database blobs.

Use S3 to store the finished songs.

A simple key structure might look like:

```text
songs/
  <user-id>/
    <song-id>/
      final.mp3
      cover.jpg
```

For example:

```text
songs/
  8b2.../
    a91.../
      final.mp3
```

Use opaque identifiers rather than names or stories in object keys.

### Recommended upload flow

1. The worker receives the generated audio.
2. It uploads the file to a private S3 bucket.
3. It stores the S3 object key in PostgreSQL.
4. It marks the song as completed.
5. When the user requests playback, your backend verifies ownership.
6. Your backend returns a short-lived presigned URL.

For private songs, keep the bucket private and avoid permanent public object URLs.

### Should you use CloudFront?

Yes, once audio delivery becomes a meaningful part of your traffic.

CloudFront can reduce repeated origin downloads and improve delivery for geographically distributed users.

However, signed URLs and signed cookies must be configured correctly if you want CloudFront to enforce private access.

For an MVP, S3 presigned URLs are simpler.

---

# 11. Pricing and business model

You have two primary monetization options.

## Option A: Pay per song

Users pay for each song they generate.

For example, you could test these prices:

| Product | Illustrative price |
|---|---:|
| Short personalized song | ₹199 |
| Standard personalized song | ₹399 |
| Premium song with additional options | ₹699 |
| Additional audio version | ₹99–₹199 |

These are proposed test prices, not verified market prices or validated willingness-to-pay estimates.

I would start with one standard product and perhaps one premium option. Too many packages make the checkout experience unnecessarily complicated.

## Option B: Subscription or credit packs

Users purchase credits and spend them on songs.

For example:

- 1 credit: one standard song.
- Additional credits: discounted bundles.
- Premium credits: longer songs or extra versions.

This can work well if you expect repeat customers, gifting businesses, wedding planners, or corporate customers.

However, I would initially prioritize pay-per-song. Personalized songs are naturally an occasional purchase for many consumers, so recurring subscriptions may be harder to sell without additional features.

## 11.1 A cost model you should build before launch

Your cost per completed song consists of more than the Claude API call.

Include:

- Claude lyric generation.
- Music generation.
- Additional generation attempts.
- S3 storage.
- Audio delivery.
- Database and compute.
- Email and payment processing.
- Refunds.
- Support costs.
- Taxes and other applicable charges.

For an initial cost model, use:

\[
\text{Cost per completed song} =
C_{\text{lyrics}} +
C_{\text{music}} +
C_{\text{retries}} +
C_{\text{infrastructure}} +
C_{\text{delivery}}
\]

Your music provider will probably be the largest variable cost, but you should measure this rather than assume it.

### Example unit economics

The following is a hypothetical model to illustrate how to calculate profitability. It is not a quotation from any AI provider.

Assume:

- Selling price: ₹399.
- Music generation: ₹25 per song.
- Lyrics generation: ₹2 per song.
- Infrastructure and storage: ₹5 per song.
- Payment processing: ₹10 per order.
- Retry allowance: ₹15 per order.

Then:

| Item | Amount |
|---|---:|
| Selling price | ₹399 |
| Music generation | ₹25 |
| Lyrics generation | ₹2 |
| Infrastructure and storage | ₹5 |
| Payment processing | ₹10 |
| Retry allowance | ₹15 |
| Total modeled variable cost | ₹57 |
| Contribution before fixed costs and taxes | ₹342 |

The modeled contribution margin is approximately **85.7%**.

This is a favorable hypothetical scenario, not a forecast. You must replace these assumptions with actual API charges, payment fees, generation failure rates, and delivery costs.

The formula is:

\[
\text{Contribution margin} =
\frac{\text{Revenue} - \text{Variable costs}}{\text{Revenue}}
\times 100
\]

Also remember that a contribution margin is not the same as net profit. Marketing, salaries, software subscriptions, refunds, and taxes still need to be covered.

## 11.2 How to estimate actual AI costs

ElevenLabs advertises Music API pricing starting around **$0.15 per minute of generated music** in its developer-facing materials. Treat this as a starting reference, not a guaranteed rate for your specific model, plan, or request. Confirm the current rate and billing unit before launching. [ElevenLabs](https://join.elevenlabs.io/api/developer-api?utm_source=chatgpt.com)

At that advertised rate, a two-minute generation would have an illustrative music-generation cost of $0.30.

But consider this scenario:

- A customer pays for one song.
- The first generation has a pronunciation problem.
- You generate a second version.
- The customer selects the second version.

Your music-generation expense may double.

That is why your pricing model should account for retries.

I recommend tracking the following metrics from day one:

| Metric | Why it matters |
|---|---|
| Average music API cost | Determines the core production cost |
| Average attempts per completed song | Reveals the effect of regeneration |
| Successful generation rate | Measures provider reliability |
| Percentage of songs refunded | Measures product quality and customer satisfaction |
| Average revenue per order | Helps optimize pricing |
| Contribution per order | Shows how much each order contributes to overhead and profit |

### My pricing recommendation

For the MVP:

1. Offer one standard song package.
2. Include one initial audio generation.
3. Allow lyric edits before generation.
4. Decide in advance whether a failed generation gets an automatic retry.
5. Charge for optional stylistic variations or extra versions only after clearly explaining the additional cost.
6. Offer a refund when the product cannot be delivered under your stated policy.

You should not promise unlimited audio regeneration unless you have modeled its cost.

---

# 12. Payment integration

For an India-focused launch, I would evaluate Razorpay first.

For international customers, Stripe may be suitable depending on your business location, eligibility, and supported payment methods.

### Payment workflow

```text
User approves lyrics
        |
        v
Backend creates payment order
        |
        v
Frontend opens checkout
        |
        v
Customer completes payment
        |
        v
Payment provider sends webhook
        |
        v
Backend verifies payment
        |
        v
Database marks payment as PAID
        |
        v
Generation job enters queue
```

Never start a paid generation simply because the frontend tells your backend that payment succeeded.

The backend must verify the payment using the payment provider's supported verification mechanism.

For webhook processing:

- Verify the webhook signature.
- Store the provider event ID.
- Reject or ignore duplicate events safely.
- Make payment transitions idempotent.
- Create the generation job only after the payment has been verified.
- Ensure one successful payment cannot accidentally create multiple paid generations.

If you use a credit system, maintain a proper credit ledger rather than relying on a single editable `credits` column.

---

# 13. Important legal and licensing considerations

This is especially important because you intend to sell the generated songs, not just experiment with AI.

## 13.1 Commercial rights for generated music

Before choosing a music provider, establish that its terms allow your intended business model.

Your use case involves more than listening to generated music. You want to generate songs through an API and deliver them to paying customers.

Check whether the provider permits:

- Commercial API use.
- Generation on behalf of end users.
- Delivery of generated files to customers.
- Downloading and storing the generated audio.
- Redistribution or licensing of the output.
- Use of generated music in paid gifts and other commercial products.
- Use of the output outside the provider's own platform.

Also determine whether your customers receive ownership, a license, or only specified usage rights.

ElevenLabs advertises broad commercial-use rights for paid plans, with certain rights depending on the plan. Its music terms should be reviewed before making promises to customers. [ElevenLabs](https://elevenlabs.io/eleven-music-api?utm_source=chatgpt.com)

Mubert also offers commercial music API plans, but its licensing and sublicensing provisions should be checked against your particular delivery model. [mubert.com](https://mubert.com/api?utm_source=chatgpt.com)

## 13.2 Avoid generating songs that imitate specific artists

Allow customers to choose broad genres and musical characteristics.

For example:

- Romantic acoustic pop.
- Upbeat Bollywood-inspired pop.
- Soft piano ballad.
- Energetic electronic music.
- Traditional folk-inspired music.

Avoid promising an exact imitation of a particular artist's voice or a copy of a copyrighted song.

Your prompt-generation system should translate user requests into general musical attributes and reject requests that would violate your provider's policies.

## 13.3 Privacy of personal stories

Users may submit sensitive relationship details, private memories, names, and personal messages.

Your privacy policy should explain:

- What information you collect.
- Why you collect it.
- Which AI providers process it.
- How long you retain stories and lyrics.
- Whether the user can delete their information.
- How generated songs are stored and shared.
- Whether any information is used for product analytics or model improvement.

Use HTTPS, encrypt sensitive data where appropriate, restrict administrative access, and avoid putting personal stories into routine application logs.

In particular, **do not make generated songs public by default**.

## 13.4 Copyright and ownership

Do not automatically promise that a customer owns every copyright associated with a generated song.

The legal position can depend on the jurisdiction, the human creative contribution, the provider's terms, and the nature of the output.

Before launching commercially, get appropriate legal advice on your customer license, copyright claims, takedown process, and music-provider agreement.

---

# 14. Development roadmap

I would build the platform in six stages.

## Stage 1: Validate music generation

**Estimated duration: 3–5 days**

Before building the full website, create a small backend proof of concept.

Tasks:

- Get a Claude API key.
- Get access to the music provider's API.
- Generate lyrics from a sample relationship story.
- Generate music using those lyrics.
- Test Hindi, English, and Hinglish if these are your intended markets.
- Check name pronunciation.
- Evaluate vocal quality.
- Confirm audio download and storage.
- Review commercial rights.

Produce at least 20–30 test songs across different genres and languages before deciding that the provider is suitable.

Pay particular attention to the proportion of songs that are good enough to deliver without regeneration.

**Deliverable:** A working script that accepts a story and produces a playable personalized song.

## Stage 2: Build the MVP frontend

**Estimated duration: 1 week**

Build:

- Landing page.
- Song creation form.
- Genre and mood selection.
- Lyrics preview.
- Lyrics editing.
- Checkout page.
- Generation progress page.
- Song result page.

Use mocked API responses initially so that you can build the frontend while the backend integration develops.

**Deliverable:** A user can complete the entire journey using mock data.

## Stage 3: Build the backend

**Estimated duration: 1–2 weeks**

Implement:

- Authentication.
- Song CRUD APIs.
- Claude integration.
- Lyrics validation.
- PostgreSQL schema.
- Music-provider adapter.
- Background job processing.
- S3 upload.
- Audio playback.
- Email delivery.

**Deliverable:** A real song can be generated and delivered without manual intervention.

## Stage 4: Add payments

**Estimated duration: 3–5 days**

Implement:

- Payment order creation.
- Checkout integration.
- Webhook verification.
- Payment status management.
- Generation authorization.
- Refund handling.
- Basic fraud protection.

**Deliverable:** A user can pay for a song and receive the finished product.

## Stage 5: Reliability and production readiness

**Estimated duration: 1 week**

Add:

- API rate limiting.
- Request validation.
- Worker retry policies.
- Duplicate-job prevention.
- Stale-job recovery.
- Monitoring and alerting.
- Audio retention policies.
- Access-control tests.
- Automated tests for payment and generation workflows.

Test failures deliberately. For example, simulate a music-provider timeout after the provider has accepted the request. Verify that your application does not accidentally charge for a duplicate generation.

**Deliverable:** A production-ready system with basic operational safeguards.

## Stage 6: Launch and optimize

**Estimated duration: 1 week**

Start with a small number of real users.

Measure:

- How many users start creating a song.
- How many complete the form.
- How many approve their lyrics.
- How many pay.
- How many songs succeed.
- How many songs need regeneration.
- How many users share their finished song.
- How many users return for another song.

Use this data to decide which features to build next.

### Overall MVP timeline

| Stage | Estimated time |
|---|---:|
| Music-provider proof of concept | 3–5 days |
| Frontend MVP | 1 week |
| Backend and integrations | 1–2 weeks |
| Payments | 3–5 days |
| Reliability testing | 1 week |
| Launch preparation | 1 week |
| **Total** | **Approximately 5–7 weeks** |

These are planning estimates for a focused implementation, not guaranteed delivery dates. Your actual timeline will depend on provider access, audio quality, payment integration, and the amount of UI polish you want.

---

# 15. AWS deployment architecture

Since you already work with AWS, I would deploy the MVP using managed services wherever possible.

| AWS service | Purpose |
|---|---|
| ECS Fargate | Run the Node.js API and background worker |
| RDS PostgreSQL | Store users, songs, jobs, and payments |
| ElastiCache for Redis | Support BullMQ queues |
| S3 | Store generated audio and cover art |
| CloudFront | Deliver audio efficiently |
| Secrets Manager | Store API keys and database credentials |
| CloudWatch | Application logs, metrics, and alarms |
| SES | Send transactional emails |
| Route 53 | Manage DNS |

### Should you use AWS Lambda instead?

You can use Lambda for short-lived API operations, payment webhooks, and lightweight processing.

However, I would initially run the BullMQ worker on ECS Fargate because it needs a continuously available worker process to consume jobs from Redis.

A serverless alternative is possible, but the queue and worker architecture must be designed around the execution limits of your chosen runtime.

### Suggested deployment topology

```text
                         Internet
                            |
                            v
                       CloudFront
                       /         \
                      v           v
                 Next.js App    S3 Audio
                      |
                      v
                 Node.js API
                      |
             +--------+--------+
             |                 |
             v                 v
       RDS PostgreSQL      Payment API
             |
             v
          Redis
             |
             v
       ECS Song Worker
          /       \
         v         v
     Claude API  Music API
```

You can deploy the frontend separately from the backend. For example, Next.js could run on a managed frontend platform while your API and worker run on AWS.

For the initial launch, avoid introducing Kubernetes or a large microservices architecture. They add operational overhead without necessarily improving your product.

---

# 16. Features to add after the MVP

Once users are successfully purchasing songs, you can differentiate your product with additional capabilities.

### A. Personalized song cover art

Generate cover art featuring the song title and a theme based on the occasion.

Allow users to upload a photograph if they want a personalized cover, with explicit consent and clear privacy controls.

### B. Personalized music videos

Combine the generated song with photographs and text to create a video suitable for sharing on WhatsApp, Instagram, and YouTube.

This could become a premium product.

### C. Multiple song versions

Generate two musical interpretations of the same lyrics.

For example:

- Romantic acoustic version.
- Upbeat pop version.
- Piano-only version.

Be careful with the costs: each additional full generation consumes provider resources.

### D. AI-assisted lyric editing

Let users request changes such as:

- Make the song more emotional.
- Include our first date.
- Make the chorus catchier.
- Use simpler Hindi.
- Make it suitable for a wedding.
- Shorten the lyrics.

The backend should update the lyrics, validate them, and require approval before generating another full song.

### E. Business and bulk orders

You could eventually target:

- Wedding planners.
- Gift businesses.
- Event organizers.
- Corporate gifting companies.
- Personalized greeting-card businesses.

These customers may generate more songs than occasional individual users.

### F. Referral and sharing system

Personalized songs are naturally shareable. Add a referral mechanism that lets users share their songs and invite others to create their own.

Keep shared audio private unless the user explicitly enables sharing.

---

# 17. What I would prioritize—and what I would avoid

There are many possible features, but the first version should remain focused.

| Priority | Feature | Reason |
|---|---|---|
| P0 | Reliable song generation | The core product |
| P0 | Lyrics preview and approval | Prevents avoidable audio-generation waste |
| P0 | Payment verification | Protects revenue |
| P0 | Background jobs and retries | Prevents failed or duplicated orders |
| P0 | Secure audio delivery | Essential for customer trust |
| P1 | User dashboard | Makes songs accessible after delivery |
| P1 | Email notifications | Reduces uncertainty while users wait |
| P1 | Admin dashboard | Helps resolve failures and monitor costs |
| P2 | Multiple music providers | Adds resilience and choice |
| P2 | Personalized video generation | Potential premium revenue |
| P2 | Subscriptions and credit bundles | Useful once repeat demand is established |

I would not build the following in the first release:

- A complicated subscription system.
- Ten different music providers.
- A sophisticated recommendation engine.
- A mobile application.
- Social networking features.
- A complex AI agent that manages every step.
- An elaborate microservices architecture.

Your first goal should be to prove that customers will pay for personalized songs and that you can deliver consistently good results at a sustainable cost.

---

# 18. Final recommendation

If I were building this product, I would make the following decisions.

**Frontend:** Next.js + TypeScript.

**Backend:** Node.js + TypeScript.

**Lyrics:** Claude API.

**Music generation:** Start with ElevenLabs Music, but first run a quality and commercial-licensing evaluation.

**Database:** PostgreSQL with Prisma.

**Background processing:** BullMQ + Redis.

**Audio storage:** Private Amazon S3 bucket.

**Delivery:** Presigned download URLs, with CloudFront added when needed.

**Payments:** Razorpay for an India-focused launch, subject to your business eligibility and integration requirements.

**Deployment:** AWS ECS Fargate for the API and worker, with managed PostgreSQL and Redis.

**Business model:** Pay per song, with optional premium versions.

**Initial target market:** Personalized songs for anniversaries, birthdays, proposals, weddings, and romantic gifts.

### The three biggest risks to solve first

1. **Music quality:** Can the provider consistently sing the supplied lyrics correctly, especially in Hindi and Hinglish?
2. **Commercial licensing:** Can you legally generate, sell, store, and deliver songs to your customers under the provider's actual API agreement?
3. **Unit economics:** How often do you need to regenerate songs, and does your selling price cover those attempts?

These three questions matter more than choosing the frontend framework or building a sophisticated dashboard.

## Your immediate next steps

I would begin with these tasks:

1. Create a Claude API account and generate a personalized song's lyrics.
2. Create an ElevenLabs account and test its Music API with those lyrics.
3. Generate 20–30 test songs across your intended languages and genres.
4. Measure generation costs, latency, lyric adherence, and the number of attempts needed to produce an acceptable song.
5. Confirm the API's commercial licensing and customer-delivery rights.
6. Build a small end-to-end proof of concept before developing the full SaaS.

Useful official documentation:

- [Claude API](https://platform.claude.com/docs/en/api/messages/create)
- [ElevenLabs Music API](https://elevenlabs.io/docs/api-reference/music/compose)
- [Mubert Music API](https://mubert.com/api/docs)
- [Prisma documentation](https://www.prisma.io/docs)
- [BullMQ documentation](https://docs.bullmq.io/)
- [Amazon S3 documentation](https://docs.aws.amazon.com/s3/)

**My strongest advice:** Build the song-generation pipeline first, not the entire website. If you can reliably turn a personal story into a good, downloadable song at a profitable cost, the rest of the platform is a fairly conventional full-stack application.