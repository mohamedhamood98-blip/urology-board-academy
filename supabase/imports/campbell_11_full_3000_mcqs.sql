-- Urology Board Academy | Campbell 11 master bank — initial build
-- Initial validated module: 10 original, single-best-answer MCQs for Chapter 1.
-- Based on subject areas in Campbell-Walsh Urology Eleventh Edition Review.
-- These are newly authored questions, not reproductions of the book's review questions.
-- Build status: initial module only; more chapter modules will be appended before the 3,000-question release.
-- Safe to rerun: exact duplicate question text within the target chapter is skipped.

BEGIN;

DO $import$
DECLARE
  v_chapter_id uuid;
  q record;
  c record;
  v_question_id uuid;
  v_choice_id uuid;
  v_correct_choice_id uuid;
  v_inserted integer := 0;
BEGIN
  SELECT ch.id
    INTO v_chapter_id
  FROM public.chapters ch
  JOIN public.books b ON b.id = ch.book_id
  WHERE b.title = 'Campbell-Walsh Urology Eleventh Edition Review'
    AND ch.chapter_number = 1
  ORDER BY ch.sort_order
  LIMIT 1;

  IF v_chapter_id IS NULL THEN
    RAISE EXCEPTION 'Campbell 11 Chapter 1 was not found. Confirm that the 156-chapter catalog seed was executed.';
  END IF;

  FOR q IN
    SELECT *
    FROM jsonb_to_recordset($questions$
    [
      {
        "topic":"Urinary symptom assessment",
        "difficulty":"easy",
        "question_text":"A 68-year-old man reports bothersome frequency, urgency, and a weak stream. Which additional step is most useful for quantifying the severity and impact of his lower urinary tract symptoms at baseline?",
        "explanation":"A validated symptom instrument such as the International Prostate Symptom Score (IPSS), including its quality-of-life question, provides a reproducible baseline and helps assess change after treatment. It does not establish the underlying diagnosis by itself.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Obtain a urine cytology in every patient","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Use a validated lower urinary tract symptom questionnaire","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Proceed directly to prostate biopsy","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Perform cystoscopy before documenting symptoms","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Measure serum creatinine as the sole symptom assessment","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Pain localization",
        "difficulty":"moderate",
        "question_text":"A patient with an acute ureteral calculus describes severe waxing-and-waning flank pain that travels toward the ipsilateral groin and testis. Which mechanism best explains the referred pain?",
        "explanation":"Ureteral visceral afferents enter spinal segments that overlap with somatic afferent pathways supplying the groin and genital region. This convergence allows ureteral pain to be perceived in those areas.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Direct irritation of the obturator nerve","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Convergence of visceral and somatic afferent pathways","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Compression of the pudendal nerve at the Alcock canal","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Isolated inflammation of the ilioinguinal nerve","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Referred pain from the sacral sympathetic chain only","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Hematuria evaluation",
        "difficulty":"moderate",
        "question_text":"A urine dipstick is strongly positive for blood, but microscopy shows no red blood cells. Which explanation should be considered?",
        "explanation":"The dipstick detects heme pigment rather than intact erythrocytes. A positive result without red cells on microscopy may reflect free hemoglobin or myoglobin; correlation with the clinical context and appropriate laboratory testing is required.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"The result proves glomerular hematuria","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Hemoglobinuria or myoglobinuria","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"The patient necessarily has a urinary tract infection","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"The dipstick is specific for intact red blood cells","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"The finding excludes pigment-related causes","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Glomerular versus urologic bleeding",
        "difficulty":"moderate",
        "question_text":"A patient with microscopic hematuria has significant proteinuria and dysmorphic erythrocytes on urine microscopy. Which source is most strongly suggested?",
        "explanation":"Proteinuria together with dysmorphic red cells supports a glomerular source of bleeding. The overall clinical picture, renal function, and further nephrologic evaluation determine the next steps.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Urethral mucosal trauma","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Glomerular disease","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Uncomplicated benign prostatic enlargement","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"A distal ureteral stone in every case","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Isolated bladder outlet obstruction","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Urinary retention",
        "difficulty":"moderate",
        "question_text":"An older man has gradually increasing abdominal distention and a very large postvoid residual but reports little discomfort. Which principle best explains this presentation?",
        "explanation":"Slowly progressive bladder outlet obstruction can permit substantial bladder distention with surprisingly little pain. The absence of pain does not exclude clinically important chronic retention or upper tract consequences.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Chronic retention always produces severe renal colic","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Gradual bladder distention may be relatively painless","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"A large residual excludes bladder outlet obstruction","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Pain perception is required for diagnosing retention","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"The bladder cannot accommodate large residual volumes","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Nocturia history",
        "difficulty":"moderate",
        "question_text":"A patient with congestive heart failure reports frequent nighttime voiding. Which physiologic change can contribute to increased urine production after the patient lies down?",
        "explanation":"Recumbency promotes mobilization of dependent peripheral fluid into the circulation. This can increase renal perfusion and nighttime urine production, particularly in patients with edema or cardiac disease.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Reduced venous return with increased peripheral fluid sequestration","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Mobilization of dependent edema with increased nocturnal diuresis","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Complete suppression of atrial natriuretic peptide","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Obligatory reduction in glomerular filtration while supine","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Increased urethral resistance caused by recumbency","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Postvoid dribbling",
        "difficulty":"easy",
        "question_text":"A man notices a small amount of urine leaking shortly after he has finished voiding, without urgency or leakage during the stream. Which mechanism most closely fits postvoid dribbling?",
        "explanation":"Postvoid dribbling commonly results from residual urine remaining in the bulbar urethra after micturition and escaping when the patient moves. Perineal pressure or urethral milking after voiding may help selected patients.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Urine retained in the bulbar urethra after voiding","is_correct":true,"sort_order":1},
          {"choice_label":"B","choice_text":"Detrusor contraction during the filling phase","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Continuous leakage through an ectopic ureter","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Stress-induced failure of the external sphincter during coughing","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Polyuria due to excessive fluid intake","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Continuous urinary incontinence",
        "difficulty":"moderate",
        "question_text":"A woman describes constant urinary wetness day and night, including between otherwise normal voluntary voids. Which category of pathology should be specifically considered?",
        "explanation":"Continuous leakage raises concern for an anatomic bypass of normal storage and voiding, such as a urinary fistula or ectopic ureter, as well as severe sphincteric incompetence. The history and examination guide targeted evaluation.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Isolated nocturnal polyuria","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Urinary fistula or ectopic ureter","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Uncomplicated urgency without incontinence","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Postvoid dribbling alone","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Transient frequency after caffeine intake","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Infected urinary obstruction",
        "difficulty":"difficult",
        "question_text":"A patient with a known ureteral stone presents with fever, rigors, flank pain, and hydronephrosis. What is the most appropriate clinical priority?",
        "explanation":"An infected obstructed collecting system is a urologic emergency. Prompt antibiotics and urgent drainage by an appropriate method are required; definitive stone treatment is generally deferred until infection is controlled.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Discharge with oral analgesia and routine follow-up","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Treat as an emergency requiring antibiotics and urgent decompression","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Delay all treatment until spontaneous stone passage","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Perform elective shock-wave lithotripsy before treating infection","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Use anticholinergic therapy as the sole intervention","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Urinary tract infection testing",
        "difficulty":"moderate",
        "question_text":"A symptomatic patient has pyuria and bacteria identified on urine microscopy. Which test is needed to identify the causative organism and guide antimicrobial susceptibility-based treatment?",
        "explanation":"Urine culture identifies the organism and provides susceptibility information. Microscopy can support the presence of inflammation and bacteriuria but does not reliably replace culture when microbiologic confirmation is required.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 1: Evaluation of the Urologic Patient",
        "choices":[
          {"choice_label":"A","choice_text":"Urine culture","is_correct":true,"sort_order":1},
          {"choice_label":"B","choice_text":"Serum prostate-specific antigen","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Urine cytology","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Plain abdominal radiography","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Serum uric acid","is_correct":false,"sort_order":5}
        ]
      }
    ]
    $questions$::jsonb)
    AS x(topic text, difficulty text, question_text text, explanation text, reference_text text, choices jsonb)
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.questions
      WHERE chapter_id = v_chapter_id
        AND question_text = q.question_text
    ) THEN
      CONTINUE;
    END IF;

    INSERT INTO public.questions
      (id, chapter_id, topic, difficulty, question_text, explanation, reference_text, is_published)
    VALUES
      (gen_random_uuid(), v_chapter_id, q.topic, q.difficulty, q.question_text,
       q.explanation, q.reference_text, true)
    RETURNING id INTO v_question_id;

    v_correct_choice_id := NULL;

    FOR c IN
      SELECT *
      FROM jsonb_to_recordset(q.choices)
      AS y(choice_label text, choice_text text, is_correct boolean, sort_order integer)
    LOOP
      INSERT INTO public.answer_choices
        (id, question_id, choice_label, choice_text, sort_order)
      VALUES
        (gen_random_uuid(), v_question_id, c.choice_label, c.choice_text, c.sort_order)
      RETURNING id INTO v_choice_id;

      IF c.is_correct THEN
        IF v_correct_choice_id IS NOT NULL THEN
          RAISE EXCEPTION 'Question has more than one correct choice: %', q.question_text;
        END IF;
        v_correct_choice_id := v_choice_id;
      END IF;
    END LOOP;

    IF v_correct_choice_id IS NULL THEN
      RAISE EXCEPTION 'Question has no correct choice: %', q.question_text;
    END IF;

    INSERT INTO public.question_keys (question_id, correct_choice_id, explanation)
    VALUES (v_question_id, v_correct_choice_id, q.explanation);

    v_inserted := v_inserted + 1;
  END LOOP;

  RAISE NOTICE 'New Chapter 1 MCQs inserted: %', v_inserted;
END
$import$;

-- Verification: should show 10 total pilot questions after the first successful run.
SELECT
  ch.chapter_number,
  ch.title AS chapter_title,
  COUNT(q.id) AS published_question_count
FROM public.chapters ch
JOIN public.books b ON b.id = ch.book_id
LEFT JOIN public.questions q ON q.chapter_id = ch.id AND q.is_published = true
WHERE b.title = 'Campbell-Walsh Urology Eleventh Edition Review'
  AND ch.chapter_number = 1
GROUP BY ch.chapter_number, ch.title;
COMMIT;
