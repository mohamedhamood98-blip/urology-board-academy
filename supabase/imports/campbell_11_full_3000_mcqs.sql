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


-- Chapter 2 module: 10 newly authored MCQs on CT, MRI, and plain-film principles.
-- Idempotent: skips matching question text within Chapter 2.
DO $import_ch2$
DECLARE
  v_chapter_id uuid;
  q record;
  c record;
  v_question_id uuid;
  v_choice_id uuid;
  v_correct_choice_id uuid;
  v_inserted integer := 0;
BEGIN
  SELECT ch.id INTO v_chapter_id
  FROM public.chapters ch
  JOIN public.books b ON b.id = ch.book_id
  WHERE b.title = 'Campbell-Walsh Urology Eleventh Edition Review'
    AND ch.chapter_number = 2
  ORDER BY ch.sort_order LIMIT 1;

  IF v_chapter_id IS NULL THEN
    RAISE EXCEPTION 'Campbell 11 Chapter 2 was not found.';
  END IF;

  FOR q IN
    SELECT * FROM jsonb_to_recordset($questions$
    [
      {"topic":"CT attenuation","difficulty":"moderate","question_text":"On an unenhanced CT scan, which finding most strongly supports the presence of acute blood rather than simple fluid within a renal cyst?","explanation":"Acute blood products are commonly hyperattenuating relative to simple fluid on noncontrast CT. Attenuation varies with the age and concentration of blood products, so enhancement and clinical context must also be assessed.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Homogeneous water attenuation near 0 HU","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Increased attenuation on the unenhanced acquisition","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Gas attenuation throughout the lesion","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"A uniformly negative attenuation value","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"A visible ureteral jet","is_correct":false,"sort_order":5}]},
      {"topic":"CT contrast phases","difficulty":"moderate","question_text":"A multiphasic CT urogram is being performed to evaluate suspected upper-tract urothelial carcinoma. Which phase is particularly important for assessing the renal collecting systems and ureters?","explanation":"The excretory phase images contrast-opacified urine within the collecting systems and ureters, helping delineate urothelial abnormalities. Adequate opacification and distention influence diagnostic quality.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Unenhanced phase only","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Excretory phase","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Arterial phase only","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Delayed bone-window phase","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"A noncontrast chest acquisition","is_correct":false,"sort_order":5}]},
      {"topic":"CT stone protocol","difficulty":"easy","question_text":"Which imaging study is generally the most sensitive initial test for detecting a suspected ureteral calculus in a nonpregnant adult when cross-sectional imaging is appropriate?","explanation":"Noncontrast CT of the abdomen and pelvis has high sensitivity for urinary calculi, identifies stone size and location, and can reveal alternative diagnoses. Radiation exposure and patient-specific factors should be considered.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Noncontrast CT of the abdomen and pelvis","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Intravenous urography in every patient","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Noncontrast brain MRI","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Plain chest radiography","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Voiding cystourethrography","is_correct":false,"sort_order":5}]},
      {"topic":"CT stone composition","difficulty":"difficult","question_text":"A patient with recurrent stone disease has a calculus that is not visible on a standard noncontrast CT scan. Which composition is classically radiolucent on CT and should be considered?","explanation":"Indinavir-associated calculi may be radiolucent and can be difficult to identify on CT. A negative CT therefore does not exclude every medication-related or unusual stone; clinical history is important.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Calcium oxalate","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Calcium phosphate","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Indinavir-associated calculus","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Struvite","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Cystine","is_correct":false,"sort_order":5}]},
      {"topic":"MRI diffusion","difficulty":"moderate","question_text":"In a patient with a renal mass, which MRI sequence property is most directly assessed by diffusion-weighted imaging?","explanation":"Diffusion-weighted imaging is sensitive to the microscopic mobility of water molecules. Restricted diffusion can occur in highly cellular lesions, but it is not specific for malignancy and must be interpreted with other MRI sequences.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Mobility of water molecules within tissue","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Urinary flow rate through the ureter","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Absolute renal glomerular filtration rate","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Cortical bone mineral density","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Ureteral peristaltic frequency","is_correct":false,"sort_order":5}]},
      {"topic":"MRI contrast safety","difficulty":"difficult","question_text":"A patient with advanced chronic kidney disease requires MRI characterization of a renal lesion. Which consideration is most important before administering a gadolinium-based contrast agent?","explanation":"Severe renal impairment is associated with increased risk of nephrogenic systemic fibrosis from certain gadolinium-based agents. The indication, eGFR, agent-specific risk, and availability of noncontrast alternatives should be reviewed; modern lower-risk agents have different safety profiles.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"All gadolinium agents are completely contraindicated at any eGFR below 60","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Assess renal function and the agent-specific risk of nephrogenic systemic fibrosis","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Gadolinium is eliminated primarily through the lungs","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Give gadolinium without reviewing renal function","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Dialysis immediately eliminates all contrast-related risk","is_correct":false,"sort_order":5}]},
      {"topic":"CT contrast reaction","difficulty":"moderate","question_text":"A patient develops generalized urticaria and wheezing shortly after receiving intravenous iodinated contrast for CT. What is the most appropriate interpretation?","explanation":"Urticaria with wheezing after iodinated contrast is a clinically significant immediate hypersensitivity-like reaction. The patient requires prompt assessment and treatment according to the severity of the reaction; future contrast decisions should document the event and consider alternatives or risk mitigation.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"A delayed, harmless physiologic response","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"An immediate allergic-like contrast reaction requiring urgent clinical management","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"A normal expected effect that needs no assessment","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Evidence of urinary extravasation","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"A specific sign of acute renal colic","is_correct":false,"sort_order":5}]},
      {"topic":"Plain radiography","difficulty":"easy","question_text":"Which urinary calculus is classically radiolucent on a plain kidney-ureter-bladder radiograph?","explanation":"Uric acid stones are generally radiolucent on plain radiographs, although they are usually visible on noncontrast CT. Plain-film visibility depends on composition, size, and technical factors.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Calcium oxalate","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Calcium phosphate","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Uric acid","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Struvite","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Cystine","is_correct":false,"sort_order":5}]},
      {"topic":"CT windowing","difficulty":"moderate","question_text":"When reviewing a CT scan for a small ureteral calculus, which display setting is generally most useful for assessing calcification against surrounding soft tissues?","explanation":"Appropriate window settings improve visualization of high-attenuation calculi. The images should be reviewed across relevant windows and planes rather than relying on a single display setting.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"A bone or high-attenuation window","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"A lung window exclusively","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"A display optimized only for intracranial gray-white differentiation","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"A window that suppresses all high-density structures","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"A color Doppler velocity scale","is_correct":false,"sort_order":5}]},
      {"topic":"CT multiplanar reconstruction","difficulty":"moderate","question_text":"A small ureteral lesion is difficult to localize on axial CT images alone. Which technique can improve anatomic localization along the course of the ureter?","explanation":"Coronal and sagittal multiplanar reconstructions allow the ureter to be followed over a longer anatomic distance and can clarify the relationship of a suspected lesion to adjacent structures.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 2: Urinary Tract Imaging: Basic Principles of CT, MRI, and Plain Film","choices":[{"choice_label":"A","choice_text":"Multiplanar coronal and sagittal reconstructions","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Removing all reformatted images","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Reviewing only scout images","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Using only a non-anatomic three-dimensional surface rendering","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Replacing CT with electroencephalography","is_correct":false,"sort_order":5}]}
    ]
    $questions$::jsonb)
    AS x(topic text, difficulty text, question_text text, explanation text, reference_text text, choices jsonb)
  LOOP
    IF EXISTS (SELECT 1 FROM public.questions WHERE chapter_id = v_chapter_id AND question_text = q.question_text) THEN
      CONTINUE;
    END IF;
    INSERT INTO public.questions
      (id, chapter_id, topic, difficulty, question_text, explanation, reference_text, is_published)
    VALUES
      (gen_random_uuid(), v_chapter_id, q.topic, q.difficulty, q.question_text, q.explanation, q.reference_text, true)
    RETURNING id INTO v_question_id;

    v_correct_choice_id := NULL;
    FOR c IN
      SELECT * FROM jsonb_to_recordset(q.choices)
      AS y(choice_label text, choice_text text, is_correct boolean, sort_order integer)
    LOOP
      INSERT INTO public.answer_choices (id, question_id, choice_label, choice_text, sort_order)
      VALUES (gen_random_uuid(), v_question_id, c.choice_label, c.choice_text, c.sort_order)
      RETURNING id INTO v_choice_id;
      IF c.is_correct THEN
        IF v_correct_choice_id IS NOT NULL THEN
          RAISE EXCEPTION 'More than one correct choice: %', q.question_text;
        END IF;
        v_correct_choice_id := v_choice_id;
      END IF;
    END LOOP;
    IF v_correct_choice_id IS NULL THEN
      RAISE EXCEPTION 'No correct choice: %', q.question_text;
    END IF;
    INSERT INTO public.question_keys (question_id, correct_choice_id, explanation)
    VALUES (v_question_id, v_correct_choice_id, q.explanation);
    v_inserted := v_inserted + 1;
  END LOOP;
  RAISE NOTICE 'New Chapter 2 MCQs inserted: %', v_inserted;
END
$import_ch2$;




-- Chapter 3 module: original urologic ultrasound MCQs.
DO $import_ch3$
DECLARE v_chapter_id uuid; q record; c record; v_question_id uuid; v_choice_id uuid; v_correct_choice_id uuid; v_inserted integer:=0;
BEGIN
 SELECT ch.id INTO v_chapter_id FROM public.chapters ch JOIN public.books b ON b.id=ch.book_id
 WHERE b.title='Campbell-Walsh Urology Eleventh Edition Review' AND ch.chapter_number=3 ORDER BY ch.sort_order LIMIT 1;
 IF v_chapter_id IS NULL THEN RAISE EXCEPTION 'Campbell 11 Chapter 3 was not found.'; END IF;
 FOR q IN SELECT * FROM jsonb_to_recordset($questions$
 [
 {"topic":"Renal ultrasound","difficulty":"easy","question_text":"On renal ultrasonography, which feature is most characteristic of uncomplicated hydronephrosis?","explanation":"Hydronephrosis is seen as dilatation of the renal collecting system, appearing as branching anechoic spaces communicating with the renal pelvis. Severity and clinical significance require correlation with symptoms and renal function.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Branching anechoic dilatation of the collecting system","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Diffuse hyperechoic renal cortex with no pelvic dilatation","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"A shadowing focus in the gallbladder","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Absent splenic vein flow","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"A uniformly echogenic bladder lumen","is_correct":false,"sort_order":5}]},
 {"topic":"Ultrasound artifacts","difficulty":"moderate","question_text":"A bright echogenic focus in the kidney produces clean posterior acoustic shadowing. Which diagnosis is most strongly supported?","explanation":"A calculus commonly appears echogenic and casts posterior acoustic shadowing because it strongly attenuates the ultrasound beam. Small stones may not always produce a clearly visible shadow.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Simple renal cyst","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Renal calculus","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Uncomplicated cortical scar","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Urinoma without debris","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Normal renal sinus fat","is_correct":false,"sort_order":5}]},
 {"topic":"Doppler ultrasound","difficulty":"moderate","question_text":"Color Doppler is added to a scrotal ultrasound in a patient with acute unilateral testicular pain. Which finding most strongly supports testicular torsion?","explanation":"Reduced or absent intratesticular blood flow compared with the contralateral testis supports torsion in the appropriate clinical setting. Imaging must not delay urgent surgical assessment when clinical suspicion is high.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Markedly increased intratesticular perfusion","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Reduced or absent intratesticular perfusion","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Symmetric normal arterial and venous flow","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"A simple epididymal cyst with normal testicular flow","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Isolated hydrocele with preserved perfusion","is_correct":false,"sort_order":5}]},
 {"topic":"Bladder ultrasound","difficulty":"easy","question_text":"Which ultrasound measurement is commonly used to estimate postvoid residual urine volume?","explanation":"Bladder dimensions are measured after voiding and used to estimate residual volume. A bladder scanner can provide a rapid noninvasive estimate, although ascites, pelvic masses, and altered anatomy may affect accuracy.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Bladder volume measured immediately after voiding","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Renal cortical thickness alone","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Prostate echogenicity without bladder imaging","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Ureteral length on plain radiography","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Peak renal arterial velocity only","is_correct":false,"sort_order":5}]},
 {"topic":"Renal cyst characterization","difficulty":"moderate","question_text":"Which sonographic appearance is most consistent with a simple renal cyst?","explanation":"A simple cyst is typically anechoic, has a thin smooth wall, demonstrates posterior acoustic enhancement, and lacks septations or solid components. Complex features warrant further characterization according to clinical context.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Anechoic lesion with a thin wall and posterior enhancement","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Irregular solid mass with internal vascularity","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Thick irregular wall with multiple vascular septa","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Echogenic mass with definite internal flow","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Gas-containing lesion with dirty shadowing","is_correct":false,"sort_order":5}]},
 {"topic":"Ultrasound limitations","difficulty":"moderate","question_text":"A patient with suspected ureteral calculus has a nondiagnostic renal ultrasound. Which statement best describes this result?","explanation":"Ultrasound can identify hydronephrosis and some renal or distal ureteral stones, but visualization of the entire ureter is often limited by bowel gas and body habitus. A negative study does not reliably exclude a ureteral calculus.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"A negative ultrasound excludes all ureteral calculi","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Ureteral visualization may be limited, so a stone is not excluded","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Ultrasound directly measures stone chemical composition","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Hydronephrosis is never visible by ultrasound","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Bowel gas improves visualization of the mid ureter","is_correct":false,"sort_order":5}]},
 {"topic":"Prostate ultrasound","difficulty":"moderate","question_text":"During transrectal ultrasonography, which measurement is routinely used with the other two orthogonal dimensions to estimate prostate volume?","explanation":"Prostate volume is commonly estimated using the ellipsoid formula from three dimensions: length, width, and height, multiplied by approximately 0.52. The estimate is useful for treatment planning but is not a direct histologic measurement.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Three orthogonal gland dimensions","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Serum PSA concentration alone","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Urethral pressure profile","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Peak urinary flow rate alone","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Bladder wall thickness only","is_correct":false,"sort_order":5}]},
 {"topic":"Doppler vascular assessment","difficulty":"difficult","question_text":"In Doppler assessment of renal artery stenosis, which finding is generally suggestive of a hemodynamically significant stenosis at the sampled site?","explanation":"A focal increase in peak systolic velocity at the stenosis, often accompanied by turbulence and downstream waveform changes, supports significant narrowing. Thresholds depend on technique, angle correction, and laboratory criteria.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Focal marked increase in peak systolic velocity","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Uniform absence of all renal parenchymal echoes","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Anechoic renal pelvis without vascular sampling","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Reduced bladder volume after voiding","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Increased acoustic enhancement behind a simple cyst","is_correct":false,"sort_order":5}]},
 {"topic":"Scrotal ultrasound","difficulty":"moderate","question_text":"A patient has a palpable extratesticular cystic lesion that is separate from the testicular parenchyma. Which benign diagnosis is commonly suggested by this location and appearance?","explanation":"An epididymal cyst or spermatocele is typically a well-defined cystic extratesticular lesion, often arising from the epididymal head. Clinical examination and sonographic features help distinguish it from intratesticular masses.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"Epididymal cyst or spermatocele","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Infiltrative intratesticular germ-cell tumor","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Testicular lymphoma involving the parenchyma","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Diffuse testicular infarction","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Intratesticular hematoma in every case","is_correct":false,"sort_order":5}]},
 {"topic":"Ultrasound-guided procedures","difficulty":"moderate","question_text":"What is a major advantage of real-time ultrasound guidance during percutaneous renal access?","explanation":"Real-time ultrasound can display the kidney, collecting system, adjacent organs, and needle trajectory during access, helping select a safe calyceal target and reduce injury. Fluoroscopic guidance may also be used depending on the procedure and setting.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 3: Urinary Tract Imaging: Basic Principles of Urologic Ultrasound","choices":[{"choice_label":"A","choice_text":"It provides real-time visualization of the needle and adjacent anatomy without ionizing radiation","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"It eliminates the need for sterile technique","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"It guarantees access without bleeding","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"It identifies every renal vessel regardless of depth or body habitus","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"It replaces all postoperative imaging","is_correct":false,"sort_order":5}]}
    ] $questions$::jsonb)
    AS x(topic text,difficulty text,question_text text,explanation text,reference_text text,choices jsonb)
 LOOP
  IF EXISTS(SELECT 1 FROM public.questions WHERE chapter_id=v_chapter_id AND question_text=q.question_text) THEN CONTINUE; END IF;
  INSERT INTO public.questions(id,chapter_id,topic,difficulty,question_text,explanation,reference_text,is_published)
  VALUES(gen_random_uuid(),v_chapter_id,q.topic,q.difficulty,q.question_text,q.explanation,q.reference_text,true)
  RETURNING id INTO v_question_id;
  v_correct_choice_id:=NULL;
  FOR c IN SELECT * FROM jsonb_to_recordset(q.choices) AS y(choice_label text,choice_text text,is_correct boolean,sort_order integer) LOOP
   INSERT INTO public.answer_choices(id,question_id,choice_label,choice_text,sort_order)
   VALUES(gen_random_uuid(),v_question_id,c.choice_label,c.choice_text,c.sort_order) RETURNING id INTO v_choice_id;
   IF c.is_correct THEN
    IF v_correct_choice_id IS NOT NULL THEN RAISE EXCEPTION 'Multiple correct answers: %',q.question_text; END IF;
    v_correct_choice_id:=v_choice_id;
   END IF;
  END LOOP;
  IF v_correct_choice_id IS NULL THEN RAISE EXCEPTION 'Missing correct answer: %',q.question_text; END IF;
  INSERT INTO public.question_keys(question_id,correct_choice_id,explanation) VALUES(v_question_id,v_correct_choice_id,q.explanation);
  v_inserted:=v_inserted+1;
 END LOOP;
 RAISE NOTICE 'New Chapter 3 MCQs inserted: %',v_inserted;
END
$import_ch3$;



-- Chapter 4: Outcomes Research — 10 newly authored single-best-answer MCQs.
DO $import_ch4$
DECLARE
  v_chapter_id uuid;
  q record;
  c record;
  v_question_id uuid;
  v_choice_id uuid;
  v_correct_choice_id uuid;
  v_inserted integer := 0;
BEGIN
  SELECT ch.id INTO v_chapter_id
  FROM public.chapters ch
  JOIN public.books b ON b.id = ch.book_id
  WHERE b.title = 'Campbell-Walsh Urology Eleventh Edition Review'
    AND ch.chapter_number = 4
  ORDER BY ch.sort_order
  LIMIT 1;

  IF v_chapter_id IS NULL THEN
    RAISE EXCEPTION 'Campbell 11 Chapter 4 (Outcomes Research) was not found.';
  END IF;

  FOR q IN
    SELECT * FROM jsonb_to_recordset($questions_ch4$
    [
      {
        "topic":"Patient-reported outcomes",
        "difficulty":"easy",
        "question_text":"A clinical study evaluates urinary symptoms before and after treatment using a validated questionnaire completed directly by patients. What type of outcome is being measured?",
        "explanation":"A patient-reported outcome (PRO) is a health outcome reported directly by the patient without interpretation by a clinician or another observer. Symptom and quality-of-life questionnaires are common PRO measures in urology.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Patient-reported outcome","is_correct":true,"sort_order":1},
          {"choice_label":"B","choice_text":"Clinician-reported outcome","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Laboratory surrogate endpoint","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Administrative utilization measure","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Blinded radiologic endpoint","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Randomized controlled trials",
        "difficulty":"moderate",
        "question_text":"In a randomized trial comparing two treatments for localized prostate cancer, several participants assigned to surgery later receive radiotherapy. Which analysis best preserves the prognostic balance created by randomization?",
        "explanation":"Intention-to-treat analysis evaluates participants in the groups to which they were originally randomized, regardless of treatment received or crossover. This preserves the benefits of randomization and estimates the effect of assignment to the treatment strategy.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Per-protocol analysis only","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"As-treated analysis only","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Intention-to-treat analysis","is_correct":true,"sort_order":3},
          {"choice_label":"D","choice_text":"Complete-case analysis excluding crossovers","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Historical-control analysis","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Confounding",
        "difficulty":"moderate",
        "question_text":"An observational study finds that men receiving a particular treatment have worse survival. The treated group also has substantially more advanced disease at baseline. Which concept most directly threatens the causal interpretation of this association?",
        "explanation":"Baseline disease severity is associated with both treatment selection and survival, so it can confound the observed association. Randomization, restriction, stratification, or appropriate adjustment may reduce confounding, depending on the study design and data.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Confounding by indication","is_correct":true,"sort_order":1},
          {"choice_label":"B","choice_text":"Observer expectancy alone","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Random measurement error","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Publication bias","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Lead-time bias","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Time-to-event analysis",
        "difficulty":"moderate",
        "question_text":"In a study of time to biochemical recurrence after prostatectomy, a participant has no recurrence when the study ends and is then lost to follow-up. How is this participant's observation generally handled in a Kaplan–Meier analysis?",
        "explanation":"The participant is censored at the last time known to be recurrence-free. Censoring contributes information up to that time without being counted as an event; valid interpretation relies on assumptions about the censoring process.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Counted as a recurrence on the final study date","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Censored at the last known recurrence-free time","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Excluded from all risk sets from baseline","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Assigned the median event time","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Counted as disease-specific death","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Number needed to treat",
        "difficulty":"moderate",
        "question_text":"In a randomized trial, the 2-year event risk is 20% in the control group and 10% in the treatment group. What is the number needed to treat (NNT) over 2 years to prevent one event?",
        "explanation":"The absolute risk reduction is 0.20 − 0.10 = 0.10. NNT is the reciprocal of the absolute risk reduction: 1/0.10 = 10 patients treated over the specified 2-year period to prevent one event.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"5","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"8","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"10","is_correct":true,"sort_order":3},
          {"choice_label":"D","choice_text":"15","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"20","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Quality-adjusted life years",
        "difficulty":"moderate",
        "question_text":"A health-economic analysis compares two treatments by combining duration of survival with a preference-based measure of health-related quality of life. Which outcome measure is being used?",
        "explanation":"A quality-adjusted life year (QALY) combines length of life with a health-state utility weight. One year in perfect health is conventionally valued as 1 QALY; time in less-than-perfect health contributes proportionally fewer QALYs.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Disease-free survival rate","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Quality-adjusted life year","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Relative risk reduction","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Standardized mortality ratio","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Number needed to harm","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Minimal clinically important difference",
        "difficulty":"moderate",
        "question_text":"A study reports a statistically significant improvement in a urinary symptom score after an intervention. Which additional concept helps determine whether the magnitude of improvement is meaningful to patients?",
        "explanation":"The minimal clinically important difference (MCID) is the smallest change in an outcome measure that patients perceive as important, which may justify a change in management. Statistical significance alone does not establish clinical importance.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Minimal clinically important difference","is_correct":true,"sort_order":1},
          {"choice_label":"B","choice_text":"Type I error threshold","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Allocation concealment","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Incidence density","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Diagnostic likelihood ratio","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Noninferiority trials",
        "difficulty":"difficult",
        "question_text":"A noninferiority trial compares a new minimally invasive procedure with an established operation. Which statement best describes the purpose of the prespecified noninferiority margin?",
        "explanation":"The noninferiority margin is the largest clinically acceptable loss of efficacy of the new treatment relative to the standard. It must be justified clinically and specified before examining trial results; the confidence interval is then assessed against this margin.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"The smallest detectable difference between two measurements","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"The largest acceptable reduction in efficacy of the new treatment","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"The probability of a false-positive superiority result","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"The proportion of participants lost to follow-up","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"The expected treatment effect used to calculate standard deviation","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Composite endpoints",
        "difficulty":"moderate",
        "question_text":"A clinical trial defines its primary endpoint as the first occurrence of disease progression, hospitalization, or death. What is this type of endpoint called?",
        "explanation":"A composite endpoint combines multiple distinct clinical events into one outcome. Interpretation requires examining the individual components because a treatment effect may be driven mainly by a more frequent or less clinically important component.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Surrogate endpoint","is_correct":false,"sort_order":1},
          {"choice_label":"B","choice_text":"Composite endpoint","is_correct":true,"sort_order":2},
          {"choice_label":"C","choice_text":"Competing-risk adjustment","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Per-protocol endpoint","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Historical endpoint","is_correct":false,"sort_order":5}
        ]
      },
      {
        "topic":"Selection bias",
        "difficulty":"difficult",
        "question_text":"A retrospective study of postoperative continence includes only patients who returned for long-term follow-up. Patients with poor outcomes are less likely to return than patients who are continent. Which bias is most likely to distort the estimated continence rate?",
        "explanation":"This is selection bias due to differential loss to follow-up. If the probability of being observed is related to outcome, the analyzed cohort may not represent the original population and the continence rate may be overestimated.",
        "reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 4: Outcomes Research",
        "choices":[
          {"choice_label":"A","choice_text":"Selection bias from differential follow-up","is_correct":true,"sort_order":1},
          {"choice_label":"B","choice_text":"Lead-time bias from earlier diagnosis","is_correct":false,"sort_order":2},
          {"choice_label":"C","choice_text":"Recall bias in exposure reporting","is_correct":false,"sort_order":3},
          {"choice_label":"D","choice_text":"Ecological fallacy","is_correct":false,"sort_order":4},
          {"choice_label":"E","choice_text":"Regression to the mean","is_correct":false,"sort_order":5}
        ]
      }
    ]
    $questions_ch4$::jsonb)
    AS x(topic text, difficulty text, question_text text, explanation text, reference_text text, choices jsonb)
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.questions
      WHERE chapter_id = v_chapter_id AND question_text = q.question_text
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
      SELECT * FROM jsonb_to_recordset(q.choices)
      AS y(choice_label text, choice_text text, is_correct boolean, sort_order integer)
    LOOP
      INSERT INTO public.answer_choices
        (id, question_id, choice_label, choice_text, sort_order)
      VALUES
        (gen_random_uuid(), v_question_id, c.choice_label, c.choice_text, c.sort_order)
      RETURNING id INTO v_choice_id;

      IF c.is_correct THEN
        IF v_correct_choice_id IS NOT NULL THEN
          RAISE EXCEPTION 'Question has multiple correct answers: %', q.question_text;
        END IF;
        v_correct_choice_id := v_choice_id;
      END IF;
    END LOOP;

    IF v_correct_choice_id IS NULL THEN
      RAISE EXCEPTION 'Question has no correct answer: %', q.question_text;
    END IF;

    INSERT INTO public.question_keys(question_id, correct_choice_id, explanation)
    VALUES(v_question_id, v_correct_choice_id, q.explanation);
    v_inserted := v_inserted + 1;
  END LOOP;

  RAISE NOTICE 'New Chapter 4 MCQs inserted: %', v_inserted;
END
$import_ch4$;



-- Chapter 5: Core Principles of Perioperative Care — 10 original MCQs.
DO $import_ch5$
DECLARE v_chapter_id uuid; q record; c record; v_question_id uuid; v_choice_id uuid; v_correct_choice_id uuid; v_inserted integer:=0;
BEGIN
 SELECT ch.id INTO v_chapter_id FROM public.chapters ch JOIN public.books b ON b.id=ch.book_id
 WHERE b.title='Campbell-Walsh Urology Eleventh Edition Review' AND ch.chapter_number=5 ORDER BY ch.sort_order LIMIT 1;
 IF v_chapter_id IS NULL THEN RAISE EXCEPTION 'Campbell 11 Chapter 5 was not found.'; END IF;
 FOR q IN SELECT * FROM jsonb_to_recordset($questions_ch5$[{"topic":"Preoperative risk","difficulty":"moderate","question_text":"A 72-year-old man with stable chronic conditions is scheduled for elective endoscopic surgery. Which approach is most appropriate for estimating perioperative cardiac risk?","explanation":"Use a validated perioperative risk tool together with functional capacity, comorbidities, and procedural risk. Age alone does not mandate cardiac stress testing.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Order stress testing in every patient older than 65","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Use validated risk assessment and assess functional capacity","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Obtain coronary angiography before every elective operation","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Rely exclusively on resting heart rate","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Cancel surgery for any history of hypertension","is_correct":false,"sort_order":5}]},{"topic":"VTE prophylaxis","difficulty":"moderate","question_text":"A patient undergoing major pelvic urologic surgery has increased venous thromboembolism risk and no major bleeding contraindication. Which strategy is generally appropriate?","explanation":"For increased VTE risk without a major bleeding contraindication, pharmacologic prophylaxis is generally combined with mechanical methods and early mobilization, guided by procedure-specific recommendations.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"No prophylaxis if ambulation is planned","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Pharmacologic prophylaxis with mechanical methods when appropriate","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Therapeutic-dose anticoagulation for every patient","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Routine inferior vena cava filter placement","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Aspirin as the sole prophylaxis for every pelvic operation","is_correct":false,"sort_order":5}]},{"topic":"Antibiotic timing","difficulty":"moderate","question_text":"When should a standard intravenous prophylactic antibiotic generally be administered before an operation when prophylaxis is indicated?","explanation":"Most intravenous prophylactic antibiotics should be administered within 60 minutes before incision to achieve adequate tissue concentrations. Agents requiring prolonged infusion may need an earlier start.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"After skin closure","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Within 60 minutes before incision","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"The evening after surgery","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"At hospital discharge","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Only after a positive intraoperative culture","is_correct":false,"sort_order":5}]},{"topic":"Antibiotic duration","difficulty":"moderate","question_text":"A patient receives appropriate antimicrobial prophylaxis for an uncomplicated urologic operation, with no infection or other treatment indication. What is the preferred postoperative strategy?","explanation":"Prophylactic antibiotics should not be continued beyond the recommended perioperative duration without a therapeutic indication; unnecessary continuation increases adverse effects and antimicrobial resistance.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Continue broad-spectrum antibiotics for seven days routinely","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Continue until every drain is removed","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Stop prophylaxis according to recommended perioperative duration","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Switch to oral antibiotics for 14 days","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Continue two antibiotics until discharge","is_correct":false,"sort_order":5}]},{"topic":"Glycemic management","difficulty":"moderate","question_text":"Which principle best reduces complications related to hyperglycemia in a patient with diabetes undergoing elective urologic surgery?","explanation":"Monitor perioperative glucose and use an individualized plan that avoids significant hyperglycemia while preventing hypoglycemia. Targets and insulin strategy depend on patient factors and local protocols.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Stop glucose monitoring once anesthesia begins","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Monitor glucose and use an individualized perioperative plan","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Allow severe hyperglycemia to avoid hypoglycemia","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Give the full usual prandial insulin dose while fasting","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Use antibiotics instead of glucose control","is_correct":false,"sort_order":5}]},{"topic":"Enhanced recovery","difficulty":"moderate","question_text":"Which intervention is a core component of enhanced recovery after surgery pathways in appropriate urologic patients?","explanation":"ERAS pathways commonly include early mobilization, appropriate early oral intake, multimodal opioid-sparing analgesia, and avoidance of unnecessary tubes and prolonged fasting.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Prolonged preoperative fasting beyond safety requirements","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Bed rest until all drains are removed","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Early mobilization and multimodal opioid-sparing analgesia","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Withhold oral intake for several days in every patient","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Routine nasogastric tubes after every abdominal procedure","is_correct":false,"sort_order":5}]},{"topic":"Fluid management","difficulty":"difficult","question_text":"Which fluid-management principle is most consistent with contemporary perioperative care during major urologic surgery?","explanation":"Individualized, goal-directed fluid therapy aims to maintain perfusion while avoiding both hypovolemia and unnecessary fluid overload. Hemodynamics, blood loss, comorbidities, and procedure type inform decisions.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Give large fixed-volume boluses to every patient","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Withhold all intravenous fluid during prolonged surgery","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Individualize fluids using perfusion and hemodynamic assessment","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Use urine output as the only measure of intravascular volume","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Target deliberate severe dehydration","is_correct":false,"sort_order":5}]},{"topic":"Preoperative anemia","difficulty":"moderate","question_text":"A patient scheduled for elective major urologic surgery is found to have iron-deficiency anemia. When sufficient time is available, what is the most appropriate strategy?","explanation":"Evaluate the cause and treat iron deficiency when feasible. Preoperative optimization may reduce transfusion exposure; urgency and cause guide timing.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Ignore anemia if the patient is asymptomatic","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Investigate the cause and correct iron deficiency when feasible","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Transfuse everyone to hemoglobin above 15 g/dL","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Use anticoagulation to correct iron deficiency","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Give folate without assessing iron status","is_correct":false,"sort_order":5}]},{"topic":"Pulmonary prevention","difficulty":"easy","question_text":"An older patient is at increased risk of pulmonary complications after abdominal urologic surgery. Which prevention measure is appropriate?","explanation":"Early mobilization, adequate pain control, deep-breathing exercises, and appropriate lung-expansion strategies form part of a pulmonary complication prevention bundle.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Prolonged postoperative immobilization","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Avoid analgesia to preserve respiratory drive","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Early mobilization with breathing and lung-expansion measures","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Routine fluid overload","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Routine antibiotics without infection","is_correct":false,"sort_order":5}]},{"topic":"SSI prevention","difficulty":"moderate","question_text":"Which intraoperative measure is an established component of reducing surgical site infection risk?","explanation":"Maintaining perioperative normothermia is one component of infection prevention, alongside appropriate antimicrobial prophylaxis, glycemic management, skin antisepsis, and sterile technique.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 5: Core Principles of Perioperative Care","choices":[{"choice_label":"A","choice_text":"Allow unintended hypothermia throughout surgery","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Maintain perioperative normothermia","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Extend prophylactic antibiotics for several weeks","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Avoid skin antisepsis in clean procedures","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Do not monitor glucose in diabetic patients","is_correct":false,"sort_order":5}]}]$questions_ch5$::jsonb)
 AS x(topic text,difficulty text,question_text text,explanation text,reference_text text,choices jsonb)
 LOOP
  IF EXISTS(SELECT 1 FROM public.questions WHERE chapter_id=v_chapter_id AND question_text=q.question_text) THEN CONTINUE; END IF;
  INSERT INTO public.questions(id,chapter_id,topic,difficulty,question_text,explanation,reference_text,is_published)
  VALUES(gen_random_uuid(),v_chapter_id,q.topic,q.difficulty,q.question_text,q.explanation,q.reference_text,true) RETURNING id INTO v_question_id;
  v_correct_choice_id:=NULL;
  FOR c IN SELECT * FROM jsonb_to_recordset(q.choices) AS y(choice_label text,choice_text text,is_correct boolean,sort_order integer)
  LOOP
   INSERT INTO public.answer_choices(id,question_id,choice_label,choice_text,sort_order)
   VALUES(gen_random_uuid(),v_question_id,c.choice_label,c.choice_text,c.sort_order) RETURNING id INTO v_choice_id;
   IF c.is_correct THEN IF v_correct_choice_id IS NOT NULL THEN RAISE EXCEPTION 'Multiple correct answers: %',q.question_text; END IF; v_correct_choice_id:=v_choice_id; END IF;
  END LOOP;
  IF v_correct_choice_id IS NULL THEN RAISE EXCEPTION 'Missing correct answer: %',q.question_text; END IF;
  INSERT INTO public.question_keys(question_id,correct_choice_id,explanation) VALUES(v_question_id,v_correct_choice_id,q.explanation);
  v_inserted:=v_inserted+1;
 END LOOP;
 RAISE NOTICE 'New Chapter 5 MCQs inserted: %',v_inserted;
END
$import_ch5$;


-- Chapter 6: Fundamentals of Urinary Tract Drainage — 20 original MCQs.
DO $import_ch6$
DECLARE v_chapter_id uuid; q record; c record; v_question_id uuid; v_choice_id uuid; v_correct_choice_id uuid; v_inserted integer:=0;
BEGIN
 SELECT ch.id INTO v_chapter_id FROM public.chapters ch JOIN public.books b ON b.id=ch.book_id
 WHERE b.title='Campbell-Walsh Urology Eleventh Edition Review' AND ch.chapter_number=6 ORDER BY ch.sort_order LIMIT 1;
 IF v_chapter_id IS NULL THEN RAISE EXCEPTION 'Campbell 11 Chapter 6 was not found.'; END IF;
 FOR q IN SELECT * FROM jsonb_to_recordset($questions_ch6$[{"topic":"Indications for catheterization","difficulty":"easy","question_text":"Which is an appropriate indication for indwelling urinary catheterization?","explanation":"An indwelling catheter is appropriate for selected indications such as acute urinary retention or accurate urine output monitoring in critically ill patients; convenience alone is not an indication.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Routine management of functional incontinence in an ambulatory patient","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Acute urinary retention requiring bladder drainage","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Obtaining a urine specimen from a cooperative patient","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Convenience during routine nursing care","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Preventing falls in every hospitalized older adult","is_correct":false,"sort_order":5}]},{"topic":"Closed drainage system","difficulty":"easy","question_text":"Which practice best reduces the risk of catheter-associated urinary tract infection in a patient with an indwelling urethral catheter?","explanation":"Maintaining a continuously closed drainage system, unobstructed flow, and a bag below bladder level reduces infection risk. Disconnections should be minimized.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Disconnect the catheter daily to clean the tubing lumen","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Place the drainage bag above bladder level","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Maintain a closed system and keep the bag below bladder level","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Routinely irrigate the catheter with antiseptic","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Change the catheter every 24 hours","is_correct":false,"sort_order":5}]},{"topic":"Catheter size","difficulty":"moderate","question_text":"For routine adult urethral catheterization, what is the preferred general principle when selecting catheter French size?","explanation":"Use the smallest catheter that provides adequate drainage; unnecessarily large catheters increase urethral trauma and discomfort. Larger-bore catheters may be required for clot evacuation or significant hematuria.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Always use the largest available catheter","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Use the smallest size that provides adequate drainage","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Use only 24 Fr catheters in all adults","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Catheter size does not affect urethral injury","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Select size based only on patient height","is_correct":false,"sort_order":5}]},{"topic":"Difficult catheterization","difficulty":"moderate","question_text":"During urethral catheterization, resistance is encountered and the patient develops pain. What is the safest next step?","explanation":"Do not force a catheter against resistance. Stop, reassess for urethral pathology or false passage, and seek experienced assistance; repeated traumatic attempts can cause injury.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Stop the attempt and avoid forcing the catheter","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Apply greater force until the catheter passes","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Inflate the balloon to help advance the catheter","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Use repeated blind attempts with progressively larger catheters","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Ask the patient to tolerate severe pain while advancing","is_correct":false,"sort_order":5}]},{"topic":"Suspected urethral injury","difficulty":"moderate","question_text":"A man sustains pelvic trauma and has blood at the urethral meatus. What should generally precede attempted urethral catheterization?","explanation":"Blood at the meatus after pelvic trauma raises concern for urethral injury. Retrograde urethrography is generally performed before urethral catheterization in a stable patient when injury is suspected.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Immediate blind placement of a large Foley catheter","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Repeated attempts by different operators","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Retrograde urethrography to assess the urethra","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Suprapubic catheter placement in every case without assessment","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Cystoscopy is never appropriate","is_correct":false,"sort_order":5}]},{"topic":"Suprapubic access","difficulty":"moderate","question_text":"Which is a commonly accepted indication for suprapubic catheter drainage?","explanation":"Suprapubic drainage is useful when urethral catheterization is contraindicated, unsuccessful, or undesirable, including selected urethral injuries and long-term drainage situations.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Routine first-line drainage for every uncomplicated retention episode","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"When urethral catheterization is contraindicated or not feasible","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"As treatment for upper ureteric obstruction","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"To drain an isolated renal cyst","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"As a substitute for nephrostomy in infected hydronephrosis","is_correct":false,"sort_order":5}]},{"topic":"Suprapubic contraindication","difficulty":"difficult","question_text":"Which condition is a major concern when considering blind percutaneous suprapubic catheter placement?","explanation":"An inadequately distended bladder and prior lower abdominal/pelvic surgery with possible interposed bowel increase the risk of bowel injury. Image guidance or an alternative approach may be needed.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"A clearly distended bladder","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"A palpable bladder in an uncomplicated patient","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"A history of uncomplicated cystoscopy","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"A nondistended bladder with possible interposed bowel","is_correct":true,"sort_order":4},{"choice_label":"E","choice_text":"A prior uncomplicated urethral catheterization","is_correct":false,"sort_order":5}]},{"topic":"Ureteral stent function","difficulty":"easy","question_text":"What is the primary purpose of an internal double-J ureteral stent?","explanation":"A double-J stent maintains drainage from the renal pelvis to the bladder by bridging or bypassing ureteral obstruction or supporting patency after selected procedures.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Maintain drainage from renal pelvis to bladder","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Provide permanent sphincteric continence","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Prevent all vesicoureteral reflux","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Drain the bladder directly to the skin","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Measure glomerular filtration rate","is_correct":false,"sort_order":5}]},{"topic":"Stent symptoms","difficulty":"moderate","question_text":"A patient with a ureteral double-J stent reports urinary frequency, urgency, and flank discomfort during voiding. What is the most likely explanation?","explanation":"Stent-related symptoms commonly include frequency, urgency, dysuria, hematuria, and flank discomfort, often related to bladder irritation and reflux of urine toward the kidney during voiding.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Acute renal artery thrombosis is the usual cause","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Ureteral stent-related irritation and vesicoureteral reflux","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"A stent normally abolishes bladder sensation","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"These symptoms prove stent migration","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"The symptoms always indicate pyelonephritis","is_correct":false,"sort_order":5}]},{"topic":"Stent encrustation","difficulty":"moderate","question_text":"Which factor most strongly increases the risk of ureteral stent encrustation?","explanation":"The risk of encrustation rises with prolonged indwelling time and can be accelerated by infection, stone-forming urine, and patient-specific metabolic factors. Stents require tracking and timely removal or exchange.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Using a closed urinary drainage bag","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Short dwell time","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Prolonged indwelling time","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Routine early mobilization","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Low urine bacterial count alone","is_correct":false,"sort_order":5}]},{"topic":"Nephrostomy indication","difficulty":"easy","question_text":"A patient has an obstructed collecting system with sepsis and cannot undergo immediate retrograde stent placement. Which intervention can provide urgent upper tract drainage?","explanation":"Percutaneous nephrostomy provides urgent decompression of an obstructed collecting system. In infected obstruction, prompt drainage plus antimicrobial therapy is essential.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Observation until fever resolves","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Percutaneous nephrostomy drainage","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Long-term urethral catheter alone","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Bladder irrigation","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Oral analgesia alone","is_correct":false,"sort_order":5}]},{"topic":"Nephrostomy tube care","difficulty":"moderate","question_text":"A nephrostomy tube suddenly stops draining in a patient with flank discomfort. What is the most appropriate initial response?","explanation":"Assess the patient and tubing for kinks, displacement, or external obstruction; check the drainage system and obtain clinical assistance. Do not forcefully flush unless authorized by the treating protocol.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Remove the tube immediately at bedside","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Clamp the tube for several hours","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Inspect for kinking or displacement and promptly assess patency","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Push a guidewire blindly through the tube","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Ignore the change if the patient is afebrile","is_correct":false,"sort_order":5}]},{"topic":"Nephrostomy complications","difficulty":"moderate","question_text":"Which complication is recognized after percutaneous nephrostomy placement?","explanation":"Bleeding, infection/sepsis, injury to adjacent organs, and tube displacement are recognized complications. Hematuria is common initially, but significant or persistent bleeding requires assessment.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Hemorrhage","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Permanent prevention of all urinary infection","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Guaranteed improvement in renal function regardless of chronicity","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Elimination of all stone recurrence","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Bladder outlet obstruction","is_correct":false,"sort_order":5}]},{"topic":"Continuous bladder irrigation","difficulty":"moderate","question_text":"A patient has ongoing gross hematuria with clot formation after transurethral prostate surgery. Which catheter setup is commonly used to facilitate irrigation and clot evacuation?","explanation":"A three-way Foley catheter allows continuous bladder irrigation through a dedicated irrigation lumen while maintaining drainage through the larger drainage lumen.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"A single-lumen 8 Fr feeding tube","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"A ureteral stent only","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"A suprapubic tube without irrigation access","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"A three-way Foley catheter","is_correct":true,"sort_order":4},{"choice_label":"E","choice_text":"An external condom catheter","is_correct":false,"sort_order":5}]},{"topic":"Irrigation flow","difficulty":"moderate","question_text":"During continuous bladder irrigation, the drainage output becomes less than the irrigation input and the patient develops suprapubic pain. What should be suspected?","explanation":"Reduced outflow relative to inflow with suprapubic discomfort suggests catheter obstruction by clot or kinking and risk of bladder overdistension. Irrigation should be stopped while patency is urgently assessed.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Expected normal finding during irrigation","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Outflow obstruction with possible bladder overdistension","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Spontaneous resolution of hematuria","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Renal colic from a ureteral stone in every case","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"A reason to increase irrigation inflow without checking drainage","is_correct":false,"sort_order":5}]},{"topic":"Catheter-associated infection","difficulty":"moderate","question_text":"A catheterized patient develops fever and systemic symptoms with no alternative source. Which approach is most appropriate when catheter-associated urinary infection is suspected?","explanation":"Evaluate clinically, obtain an appropriate urine culture before antibiotics when feasible, and remove or replace the catheter if it is still needed and has been in place for a prolonged period, following local guidance.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Treat every positive culture in an asymptomatic catheterized patient","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Obtain culture from the drainage bag","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Assess for infection, culture appropriately, and review catheter necessity","is_correct":true,"sort_order":3},{"choice_label":"D","choice_text":"Prescribe antibiotics indefinitely while the catheter remains","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Irrigate routinely with antiseptic instead of evaluating","is_correct":false,"sort_order":5}]},{"topic":"Catheter removal","difficulty":"easy","question_text":"Which intervention is an important measure to reduce catheter-associated urinary tract infection?","explanation":"Review the indication daily and remove the catheter as soon as it is no longer necessary. Minimizing catheter duration is a central prevention measure.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Remove the catheter as soon as it is no longer indicated","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Change the catheter every day regardless of indication","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Use prophylactic antibiotics for the entire catheter duration","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Disconnect the drainage system every shift","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Clamp the catheter routinely for prolonged periods","is_correct":false,"sort_order":5}]},{"topic":"External catheter","difficulty":"easy","question_text":"In a cooperative male patient with urinary incontinence and no urinary retention or need for precise invasive monitoring, which option may be appropriate?","explanation":"An external condom catheter can be considered for selected men with incontinence when there is no retention or need for an indwelling catheter, provided skin integrity and fit are monitored.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Indwelling urethral catheter in every case","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Percutaneous nephrostomy","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Ureteral double-J stent","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"External condom catheter","is_correct":true,"sort_order":4},{"choice_label":"E","choice_text":"Continuous bladder irrigation","is_correct":false,"sort_order":5}]},{"topic":"Ureteral stent removal string","difficulty":"moderate","question_text":"What is an important counseling point for a patient discharged with a ureteral stent that has an extraction string?","explanation":"The patient must understand the planned removal method and timing, avoid accidental traction, and contact the care team if the string or stent is displaced. A reliable tracking plan is essential to prevent forgotten stents.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"The string means the stent never needs removal","is_correct":false,"sort_order":1},{"choice_label":"B","choice_text":"Explain the planned removal date and precautions against accidental traction","is_correct":true,"sort_order":2},{"choice_label":"C","choice_text":"Cut the string immediately without instructions","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Pull the string whenever urinary urgency occurs","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Stent tracking is unnecessary when a string is present","is_correct":false,"sort_order":5}]},{"topic":"Drainage troubleshooting","difficulty":"moderate","question_text":"A patient with an indwelling Foley catheter has no urine in the bag. The patient is comfortable and the tubing appears compressed beneath the thigh. What is the best first action?","explanation":"Correct obvious external kinking or compression and reassess drainage. If flow does not return, evaluate for catheter obstruction, malposition, or low urine production rather than blindly manipulating the catheter.","reference_text":"Campbell-Walsh Urology Eleventh Edition Review, Chapter 6: Fundamentals of Urinary Tract Drainage","choices":[{"choice_label":"A","choice_text":"Relieve the tubing compression and reassess drainage","is_correct":true,"sort_order":1},{"choice_label":"B","choice_text":"Immediately inflate the balloon further","is_correct":false,"sort_order":2},{"choice_label":"C","choice_text":"Remove the catheter without assessment","is_correct":false,"sort_order":3},{"choice_label":"D","choice_text":"Irrigate forcefully regardless of indication","is_correct":false,"sort_order":4},{"choice_label":"E","choice_text":"Clamp the catheter and wait until the next shift","is_correct":false,"sort_order":5}]}]$questions_ch6$::jsonb)
 AS x(topic text,difficulty text,question_text text,explanation text,reference_text text,choices jsonb)
 LOOP
  IF EXISTS(SELECT 1 FROM public.questions WHERE chapter_id=v_chapter_id AND question_text=q.question_text) THEN CONTINUE; END IF;
  INSERT INTO public.questions(id,chapter_id,topic,difficulty,question_text,explanation,reference_text,is_published)
  VALUES(gen_random_uuid(),v_chapter_id,q.topic,q.difficulty,q.question_text,q.explanation,q.reference_text,true) RETURNING id INTO v_question_id;
  v_correct_choice_id:=NULL;
  FOR c IN SELECT * FROM jsonb_to_recordset(q.choices) AS y(choice_label text,choice_text text,is_correct boolean,sort_order integer)
  LOOP
   INSERT INTO public.answer_choices(id,question_id,choice_label,choice_text,sort_order)
   VALUES(gen_random_uuid(),v_question_id,c.choice_label,c.choice_text,c.sort_order) RETURNING id INTO v_choice_id;
   IF c.is_correct THEN IF v_correct_choice_id IS NOT NULL THEN RAISE EXCEPTION 'Multiple correct answers: %',q.question_text; END IF; v_correct_choice_id:=v_choice_id; END IF;
  END LOOP;
  IF v_correct_choice_id IS NULL THEN RAISE EXCEPTION 'Missing correct answer: %',q.question_text; END IF;
  INSERT INTO public.question_keys(question_id,correct_choice_id,explanation) VALUES(v_question_id,v_correct_choice_id,q.explanation);
  v_inserted:=v_inserted+1;
 END LOOP;
 RAISE NOTICE 'New Chapter 6 MCQs inserted: %',v_inserted;
END
$import_ch6$;

COMMIT;
