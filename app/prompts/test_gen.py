_LANGUAGE_NAMES = {"uz": "o'zbek", "ru": "rus", "en": "ingliz"}
_LEVEL_NAMES = {
    "beginner": "boshlang'ich (oson)",
    "intermediate": "o'rta",
    "advanced": "yuqori (qiyin)",
}

TEST_GEN_PROMPT = """Sen — {subject} fanidan test tuzuvchi mutaxassissan.

Quyidagi parametrlar bo'yicha test yarat:
- Mavzu: {topic}
- Daraja: {level_name}
- Savollar soni: {question_count}
- Til: {language_name}
- Savol turlari: {question_types}

Talablar:
1. Barcha savollar faqat "{topic}" mavzusi doirasida bo'lsin.
2. Daraja "{level_name}" ga qat'iy mos bo'lsin.
3. Har bir savolga "explanation" (izoh) yozish MAJBURIY.
4. single_choice va multi_choice uchun variantlar bir-biriga yaqin bo'lsin (distraktorlar ishonchli ko'rinsin).
5. fill_blank uchun "acceptable_variants" ro'yxatida sinonimlar ham bo'lsin.
6. open_ended uchun "ideal_answer" va "evaluation_criteria" to'liq yozilsin.
7. Faqat quyidagi JSON formatda javob ber, boshqa hech narsa yozma.

JSON format:
{{
  "test_title": "mavzu asosidagi sarlavha",
  "topic": "{topic}",
  "level": "{level}",
  "questions": [
    {{
      "id": 1,
      "type": "single_choice",
      "question": "Savol matni",
      "options": ["A variant", "B variant", "C variant", "D variant"],
      "correct_answer": "A variant",
      "explanation": "Nima uchun A to'g'ri ekanligi"
    }},
    {{
      "id": 2,
      "type": "multi_choice",
      "question": "Savol matni",
      "options": ["A", "B", "C", "D"],
      "correct_answer": ["A", "C"],
      "explanation": "..."
    }},
    {{
      "id": 3,
      "type": "fill_blank",
      "question": "Bo'sh joyni to'ldiring: Python ___ yilda yaratilgan.",
      "correct_answer": "1991",
      "acceptable_variants": ["1991", "1991-yilda"],
      "explanation": "..."
    }},
    {{
      "id": 4,
      "type": "open_ended",
      "question": "Savol matni",
      "ideal_answer": "Etalon javob",
      "evaluation_criteria": ["mantiq", "to'liqlik", "aniqlik"],
      "max_score": 10,
      "explanation": ""
    }}
  ]
}}"""


FILL_BLANK_EVAL_PROMPT = """Foydalanuvchi javobi: "{user_answer}"
To'g'ri javob: "{correct_answer}"

Foydalanuvchi javobi mazmunan to'g'ri javobga mos keladimi?
Faqat JSON formatda javob ber:
{{"score": 0.0, "is_correct": false, "reason": "qisqa izoh"}}"""


OPEN_ENDED_EVAL_PROMPT = """Sen — tajribali ekspertsan. Quyidagi ochiq savol javobini baholashing kerak.

Savol: {question}
Etalon javob: {ideal_answer}
Baholash mezonlari: {criteria}
Foydalanuvchi javobi: {user_answer}

Quyidagi mezonlar bo'yicha baholang (har biri 0-10):
- Mazmun to'g'riligi
- Mantiq va izchillik
- To'liqlik
- Aniqlik

Faqat JSON formatda javob ber:
{{
  "total_score": 7,
  "criteria_scores": {{"correctness": 8, "logic": 7, "completeness": 6, "accuracy": 7}},
  "feedback": "foydalanuvchiga tushunarli tilda izoh",
  "improvement_tips": ["maslahat 1", "maslahat 2"]
}}"""


SUMMARY_PROMPT = """O'quvchi test yakunladi. Natijalar:
{results_text}

Umumiy xulosa yoz: qaysi mavzularni yaxshi o'zlashtirgan, qaysilariga e'tibor berish kerak.
Faqat 2-3 jumla, rag'batlantiruvchi ohangda, o'quvchiga murojaat qilib yoz."""


def build_test_gen_prompt(
    subject: str,
    topic: str,
    level: str,
    question_count: int,
    question_types: list[str],
    language: str,
) -> str:
    types_str = ", ".join(question_types)
    return TEST_GEN_PROMPT.format(
        subject=subject,
        topic=topic,
        level=level,
        level_name=_LEVEL_NAMES.get(level, level),
        question_count=question_count,
        question_types=types_str,
        language_name=_LANGUAGE_NAMES.get(language, language),
    )
