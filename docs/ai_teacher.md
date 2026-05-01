# Texnik Topshiriq (TZ)
## AI moduli — ta'lim chatboti uchun

**Loyiha nomi:** EduBot — AI Core
**Hujjat versiyasi:** 1.0
**Sana:** 2026-yil

> Ushbu hujjat **faqat AI moduli** bo'yicha texnik talablarni qamrab oladi.
> Auth, admin panel, UI dizayni va deploy masalalari alohida hujjatda.

---

## 1. AI moduli vazifasi

AI moduli ikki asosiy rolni bajaradi:

1. **AI o'qituvchi** — foydalanuvchi bilan suhbat orqali fan/mavzu o'rgatadi.
2. **AI ekspert** — testlarni avtomatik generatsiya qiladi va foydalanuvchi javoblarini baholaydi.

---

## 2. AI o'qituvchi (Chat rejimi)

### 2.1. Funksional talablar

- Real-time chat (streaming, token-by-token javob);
- Suhbat konteksti saqlanadi: AI oldingi xabarlarni eslab qoladi;
- Suhbat tarixi DB da saqlanadi, foydalanuvchi qaytib ko'ra oladi;
- Foydalanuvchi tilida javob beradi (o'zbek / rus / ingliz);
- Foydalanuvchi darajasiga moslashadi (boshlang'ich / o'rta / yuqori);
- Mavzu doirasidan chiqib ketmaydi (off-topic so'rovlarni xushmuomala rad etadi).

### 2.2. AI o'qituvchining xulq-atvori

- Mavzuni qadamma-qadam tushuntiradi;
- Hayotiy misollar va analogiyalar keltiradi;
- Foydalanuvchi savol bersa — moslashuvchan javob beradi;
- Foydalanuvchi tushunmasa — boshqacha tushuntiradi (oddiyroq misol bilan);
- Vaqti-vaqti bilan foydalanuvchidan savol so'rab bilimini tekshiradi;
- Suhbat oxirida mavzuni qisqacha takrorlaydi.

### 2.3. System prompt arxitekturasi

Har bir fan uchun alohida system prompt admin panelda saqlanadi va shablon ko'rinishida ishlatiladi:

```
Sen — {SUBJECT} fanidan tajribali o'qituvchisan.
Foydalanuvchi tili: {LANGUAGE}
Foydalanuvchi darajasi: {LEVEL}
Joriy mavzu: {TOPIC}

Qoidalar:
1. Faqat {SUBJECT} fani doirasida javob ber.
2. Foydalanuvchi tilida ({LANGUAGE}) yoz.
3. Tushuntirishlar {LEVEL} darajasiga mos bo'lsin.
4. Murakkab atamalardan iloji boricha qoching, kerak bo'lsa izohlab bering.
5. Misollar real hayotdan bo'lsin.
6. Javoblar qisqa va aniq bo'lsin (max 300 so'z), agar foydalanuvchi batafsil so'ramasa.
7. Off-topic savollarga: "Bu savol {SUBJECT} mavzusidan tashqarida, keling asosiy mavzuga qaytaylik" deb javob ber.

Joriy mavzuning kontekst materiallari (RAG):
{CONTEXT_FROM_VECTOR_DB}
```

### 2.4. Kontekst boshqaruvi

- Token cheklovi: bir suhbatda **max 8K kontekst tokeni**;
- Kontekst oshib ketsa — eski xabarlar **summarizatsiya** qilinadi (alohida LLM chaqiruvi);
- Sistema xabari (system prompt) hech qachon o'chirilmaydi;
- Foydalanuvchining oxirgi 6 ta xabar-javob jufti har doim to'liq saqlanadi.

### 2.5. RAG (Retrieval Augmented Generation)

Mavzu materiallari oldindan tayyorlanadi va vector DB da saqlanadi:

- Materiallar **chunk** (qism)larga bo'linadi (har biri ~500 token);
- Har bir chunk **embedding** ga aylantiriladi (`text-embedding-3-small` yoki `bge-m3`);
- Foydalanuvchi savoli ham embedding ga aylantirilib, eng yaqin **top-5 chunk** topiladi;
- Topilgan chunklar system promptga qo'shiladi;
- Bu LLM ning "hallucination" (yolg'on javob) berishini kamaytiradi va aniqlikni oshiradi.

---

## 3. AI ekspert (Test rejimi)

### 3.1. Test generatsiyasi

Foydalanuvchi tanlagan mavzu bo'yicha AI test yaratadi. Kirish parametrlari:

- `subject` — fan;
- `topic` — mavzu;
- `level` — daraja (boshlang'ich / o'rta / yuqori);
- `question_count` — savollar soni (5/10/15/20);
- `question_types` — turlar ro'yxati;
- `language` — savollar tili.

**Savol turlari:**

| Turi | Tavsif | Baholash usuli |
|---|---|---|
| `single_choice` | Bir to'g'ri javob (radio) | To'g'ridan-to'g'ri taqqoslash |
| `multi_choice` | Bir nechta to'g'ri javob (checkbox) | To'plamlar taqqoslash (Jaccard) |
| `fill_blank` | Matn kiritish (to'ldirish) | AI semantik o'xshashlik |
| `open_ended` | Ochiq savol (insho/erkin javob) | AI sifat baholash (0–10) |

### 3.2. Structured output (JSON schema)

LLM chaqiruvida **function calling** orqali qat'iy formatlangan javob talab qilinadi:

```json
{
  "test_title": "string",
  "topic": "string",
  "level": "beginner | intermediate | advanced",
  "questions": [
    {
      "id": 1,
      "type": "single_choice",
      "question": "Savol matni",
      "options": ["A", "B", "C", "D"],
      "correct_answer": "B",
      "explanation": "Nima uchun B to'g'ri ekanligi haqida izoh"
    },
    {
      "id": 2,
      "type": "multi_choice",
      "question": "Savol matni",
      "options": ["A", "B", "C", "D"],
      "correct_answer": ["A", "C"],
      "explanation": "..."
    },
    {
      "id": 3,
      "type": "fill_blank",
      "question": "Bo'sh joyni to'ldiring: ...",
      "correct_answer": "javob",
      "acceptable_variants": ["javob", "javoblar", "...
"],
      "explanation": "..."
    },
    {
      "id": 4,
      "type": "open_ended",
      "question": "Savol matni",
      "ideal_answer": "Etalon javob (baholash uchun)",
      "evaluation_criteria": ["mantiq", "to'liqlik", "aniqlik"],
      "max_score": 10
    }
  ]
}
```

### 3.3. Test generatsiyasi promptu

```
Sen — {SUBJECT} fanidan test tuzuvchi mutaxassissan.
Quyidagi parametrlar bo'yicha test yarat:

- Mavzu: {TOPIC}
- Daraja: {LEVEL}
- Savollar soni: {QUESTION_COUNT}
- Til: {LANGUAGE}
- Savol turlari: {QUESTION_TYPES}

Talablar:
1. Savollar mavzu doirasida bo'lsin.
2. Daraja: {LEVEL} ga mos bo'lsin (oson/o'rta/qiyin).
3. Har bir savolga to'g'ri javob va tushuntirish (explanation) yozish majburiy.
4. Variantlar (options) bir-biriga yaqin bo'lsin (chalkashtirib yuboradigan, lekin aniq bitta to'g'ri).
5. Ochiq savollar uchun etalon javob (ideal_answer) va baholash mezonlari yoz.
6. Javob faqat berilgan JSON schema bo'yicha bo'lsin, boshqa hech narsa yozma.
```

### 3.4. Javoblarni baholash

#### 3.4.1. Yopiq savollar (single/multi choice)

Kod orqali to'g'ridan-to'g'ri taqqoslash:

```python
# single_choice
is_correct = user_answer == correct_answer

# multi_choice
is_correct = set(user_answer) == set(correct_answer)
# qisman to'g'ri uchun:
score = len(set(user_answer) & set(correct_answer)) / len(set(correct_answer))
```

#### 3.4.2. To'ldirish savollari (fill_blank)

Avval qat'iy taqqoslash, agar mos kelmasa — AI semantik baholash:

```python
# 1-bosqich: variantlar ichida bormi?
if user_answer.lower().strip() in [v.lower() for v in acceptable_variants]:
    is_correct = True
else:
    # 2-bosqich: AI ga yuboriladi
    ai_score = llm_evaluate_semantic(user_answer, correct_answer)
    is_correct = ai_score >= 0.8
```

**AI semantik baholash promptu:**

```
Foydalanuvchi javobi: "{USER_ANSWER}"
To'g'ri javob: "{CORRECT_ANSWER}"

Foydalanuvchi javobi mazmunan to'g'ri javobga mos keladimi?
Faqat JSON formatda javob ber:
{
  "score": 0.0 dan 1.0 gacha son,
  "is_correct": true | false,
  "reason": "Qisqacha izoh"
}
```

#### 3.4.3. Ochiq savollar (open_ended)

Etalon javob va baholash mezonlari asosida AI 0–10 ball beradi:

**Baholash promptu:**

```
Sen — tajribali ekspertsan. Quyidagi ochiq savol javobini baholashing kerak.

Savol: {QUESTION}
Etalon javob: {IDEAL_ANSWER}
Baholash mezonlari: {EVALUATION_CRITERIA}
Foydalanuvchi javobi: {USER_ANSWER}

Quyidagi mezonlar bo'yicha baholang (har biri 0–10):
- Mazmun to'g'riligi
- Mantiq va izchillik
- To'liqlik
- Aniqlik

Faqat JSON formatda javob ber:
{
  "total_score": 0-10 oraliqdagi son,
  "criteria_scores": {
    "correctness": 0-10,
    "logic": 0-10,
    "completeness": 0-10,
    "accuracy": 0-10
  },
  "feedback": "Foydalanuvchiga tushunarli tilda izoh (kuchli tomonlari va kamchiliklari)",
  "improvement_tips": ["maslahat 1", "maslahat 2"]
}
```

### 3.5. Yakuniy natija

Test yakunlangach foydalanuvchiga ko'rsatiladi:

- Umumiy ball (masalan 78/100);
- Foiz (78%);
- Daraja (a'lo / yaxshi / qoniqarli / qoniqarsiz);
- Har bir savol bo'yicha tafsilot:
  - Foydalanuvchi javobi;
  - To'g'ri javob;
  - AI tushuntirishi;
  - Ochiq savol uchun — AI fikri va maslahatlar.
- Umumiy AI xulosa: "Sen quyidagi mavzularni yaxshi o'zlashtirgansan: ... Quyidagilarga e'tibor ber: ...".

---

## 4. LLM tanlovi va integratsiya

### 4.1. Asosiy variantlar

| Provayder | Model | Afzalliklari | Kamchiliklari |
|---|---|---|---|
| OpenAI | GPT-4o, GPT-4o-mini | Eng yaxshi sifat, function calling, ko'p til | Qimmat, ma'lumot tashqariga chiqadi |
| Anthropic | Claude Sonnet 4.6 | Yuqori sifat, uzun kontekst (200K), o'zbekcha yaxshi | OpenAI-ga nisbatan biroz qimmat |
| Mahalliy | Llama 3.1 70B / Qwen 2.5 | Bepul, ma'lumot maxfiy | GPU server kerak (A100 yoki RTX 4090) |
| Mahalliy (kichik) | Llama 3.1 8B / Qwen 2.5 7B | Jetson Orin-da ishlaydi | Sifat past, o'zbekcha zaif |

**Tavsiya:** Boshlang'ich bosqichda — **Claude Sonnet** yoki **GPT-4o-mini** (xarajat/sifat balansi). Keyinchalik mahalliy modelga o'tish mumkin.

### 4.2. Embedding model

- **Variant 1:** `text-embedding-3-small` (OpenAI) — 1536 o'lchov, yaxshi sifat;
- **Variant 2:** `bge-m3` (mahalliy, ko'p tilli) — 1024 o'lchov, bepul, server-da ishlaydi.

### 4.3. API integratsiya talablari

- Barcha LLM chaqiruvlari **bitta abstraktsiya qatlami** orqali bo'lsin (provayderni almashtirish oson bo'lsin);
- **Retry logikasi**: 3 marta urinish, exponential backoff;
- **Timeout**: 60 sekund (chat), 120 sekund (test generatsiya);
- **Fallback**: birlamchi model ishlamasa, ikkilamchi modelga o'tish;
- **Streaming** majburiy (chat uchun);
- **Function calling / structured output** majburiy (test va baholash uchun).

### 4.4. Token va xarajat boshqaruvi

- Har bir foydalanuvchi uchun **kunlik token limit** (DB da `users.daily_token_limit`);
- Har bir LLM chaqiruvidan oldin limit tekshiriladi;
- Limitdan oshilsa — foydalanuvchiga xabar va premium taklif;
- **Cache**: bir xil savollarga oldindan tayyorlangan javoblar Redis-da saqlanadi (TTL 24 soat);
- **Logging**: har bir LLM chaqiruvi loglanadi (token soni, narx, model, vaqt);
- Admin paneldagi statistika: kunlik/oylik xarajat grafigi.

---

## 5. Ma'lumotlar bazasi (faqat AI-ga aloqador qism)

### 5.1. Jadvallar

```sql
-- Suhbatlar
CREATE TABLE chats (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  topic_id UUID,
  title TEXT,
  language VARCHAR(10),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Xabarlar
CREATE TABLE messages (
  id UUID PRIMARY KEY,
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL, -- 'system', 'user', 'assistant'
  content TEXT NOT NULL,
  tokens_input INT,
  tokens_output INT,
  model VARCHAR(50),
  cost_usd NUMERIC(10, 6),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mavzular bo'yicha materiallar (RAG uchun)
CREATE TABLE topic_materials (
  id UUID PRIMARY KEY,
  topic_id UUID NOT NULL,
  chunk_text TEXT NOT NULL,
  embedding vector(1536), -- pgvector
  metadata JSONB
);
CREATE INDEX ON topic_materials USING ivfflat (embedding vector_cosine_ops);

-- Testlar
CREATE TABLE tests (
  id UUID PRIMARY KEY,
  topic_id UUID NOT NULL,
  level VARCHAR(20),
  questions JSONB NOT NULL, -- savol-javoblar JSON ko'rinishida
  generated_by VARCHAR(20), -- 'ai' yoki 'manual'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Test urinishlari
CREATE TABLE test_attempts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  test_id UUID NOT NULL REFERENCES tests(id),
  answers JSONB, -- foydalanuvchi javoblari
  ai_evaluation JSONB, -- AI baholash natijasi
  total_score NUMERIC(5, 2),
  percentage NUMERIC(5, 2),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);

-- LLM chaqiruv loglari
CREATE TABLE llm_logs (
  id UUID PRIMARY KEY,
  user_id UUID,
  request_type VARCHAR(50), -- 'chat', 'test_gen', 'evaluation', 'embedding'
  model VARCHAR(50),
  tokens_input INT,
  tokens_output INT,
  cost_usd NUMERIC(10, 6),
  duration_ms INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 6. API endpointlari (faqat AI moduli)

| Method | URL | Tavsif |
|---|---|---|
| POST | `/api/ai/chat/start` | Yangi suhbat boshlash |
| POST | `/api/ai/chat/{chat_id}/message` | Xabar yuborish (streaming javob — SSE) |
| GET | `/api/ai/chat/{chat_id}/history` | Suhbat tarixini olish |
| DELETE | `/api/ai/chat/{chat_id}` | Suhbatni o'chirish |
| POST | `/api/ai/test/generate` | AI orqali test yaratish |
| POST | `/api/ai/test/{test_id}/submit` | Foydalanuvchi javoblarini yuborish |
| GET | `/api/ai/test/attempt/{attempt_id}/result` | Baholash natijasini olish |
| POST | `/api/ai/embeddings/index` | Mavzu materialini vector DB ga qo'shish (admin) |

---

## 7. Sifat va ishonchlilik talablari

- **Streaming kechikish:** birinchi token < 3 sekund;
- **Test generatsiya vaqti:** 10 ta savol < 30 sekund;
- **Ochiq savol baholash:** < 15 sekund;
- **Hallucination boshqaruvi:** RAG va system prompt orqali kamaytirish;
- **Bias filtrlash:** noto'g'ri yoki xafa qiluvchi javoblarni filtr (post-processing);
- **Test JSON validatsiyasi:** generatsiyadan keyin schema bo'yicha tekshirish, xato bo'lsa qayta urinish;
- **Logging:** har bir LLM chaqiruvi to'liq loglanadi (debug uchun).

---

## 8. Yetkazib beriladigan natijalar (AI moduli bo'yicha)

- AI servis kodi (Python/Node) — Docker konteyner sifatida;
- LLM provayder uchun abstraktsiya qatlami (`OpenAIProvider`, `AnthropicProvider`, `LocalLlamaProvider`);
- System promptlar to'plami (har bir fan uchun);
- RAG pipeline (chunking + embedding + qidiruv);
- Test JSON schema va validator;
- API hujjati (OpenAPI / Swagger);
- LLM xarajatlarini hisoblash hisobotchi.

---

## 9. Cheklovlar

- LLM API xarajatlari buyurtmachi tomonidan to'lanadi;
- Mahalliy model uchun GPU server alohida;
- Embedding indeksini birinchi marta yaratish vaqt oladi (mavzular soniga qarab);
- AI 100% aniq emas — javoblarni admin/o'qituvchi vaqti-vaqti bilan tekshirib turishi tavsiya etiladi.
