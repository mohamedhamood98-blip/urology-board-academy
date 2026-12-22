-- Urology Board Academy
-- Chapter 67: Female Pelvis — 12 starter MCQs
-- Run this file in Supabase SQL Editor while signed in as the project owner.
-- Difficulty values match the database CHECK constraint: easy, moderate, difficult.
-- Idempotent: questions with the same chapter_id + question_text are skipped.

DO $seed$
DECLARE
    v_chapter_id uuid;
    v_question_id uuid;
    v_choice_id uuid;
    v_item jsonb;
    v_choice jsonb;
    v_inserted integer := 0;
BEGIN
    SELECT id INTO v_chapter_id
    FROM public.chapters
    WHERE chapter_number = 67
      AND title ILIKE '%female pelvis%'
    LIMIT 1;

    IF v_chapter_id IS NULL THEN
        RAISE EXCEPTION 'Chapter 67 - Female Pelvis was not found';
    END IF;

    FOR v_item IN
        SELECT value
        FROM jsonb_array_elements(
        $json$
        [
          {
            "topic":"Ureteric anatomy",
            "question":"During a hysterectomy, which structure normally passes superior to the ureter near the cervix?",
            "choices":[
              {"label":"A","text":"Uterine artery"},
              {"label":"B","text":"Ovarian artery"},
              {"label":"C","text":"Internal pudendal artery"},
              {"label":"D","text":"Superior gluteal artery"},
              {"label":"E","text":"Inferior epigastric artery"}
            ],
            "correct":"A",
            "explanation":"The uterine artery crosses superior to the ureter near the cervix. This relationship is classically remembered as water under the bridge."
          },
          {
            "topic":"Pelvic arterial anatomy",
            "question":"The uterine artery most commonly arises from which artery?",
            "choices":[
              {"label":"A","text":"Posterior division of internal iliac artery"},
              {"label":"B","text":"Anterior division of internal iliac artery"},
              {"label":"C","text":"External iliac artery"},
              {"label":"D","text":"Common iliac artery"},
              {"label":"E","text":"Ovarian artery"}
            ],
            "correct":"B",
            "explanation":"The uterine artery usually arises from the anterior division of the internal iliac artery."
          },
          {
            "topic":"Ovarian blood supply",
            "question":"The ovarian artery originates directly from which vessel?",
            "choices":[
              {"label":"A","text":"Internal iliac artery"},
              {"label":"B","text":"External iliac artery"},
              {"label":"C","text":"Abdominal aorta"},
              {"label":"D","text":"Uterine artery"},
              {"label":"E","text":"Common iliac artery"}
            ],
            "correct":"C",
            "explanation":"The ovarian arteries arise from the abdominal aorta, usually below the renal arteries."
          },
          {
            "topic":"Pelvic support anatomy",
            "question":"The uterosacral ligaments are particularly important in which surgical procedure?",
            "choices":[
              {"label":"A","text":"Bladder neck suspension"},
              {"label":"B","text":"Apical vaginal suspension"},
              {"label":"C","text":"Urethral diverticulectomy"},
              {"label":"D","text":"Midurethral sling placement"},
              {"label":"E","text":"Anterior abdominal wall repair"}
            ],
            "correct":"B",
            "explanation":"The uterosacral ligaments provide apical support and are used in procedures such as uterosacral ligament suspension."
          },
          {
            "topic":"Ovarian ligament anatomy",
            "question":"Which structures are contained within the suspensory ligament of the ovary (infundibulopelvic ligament)?",
            "choices":[
              {"label":"A","text":"Uterine vessels"},
              {"label":"B","text":"Ovarian vessels"},
              {"label":"C","text":"Internal pudendal vessels"},
              {"label":"D","text":"Obturator vessels"},
              {"label":"E","text":"Inferior epigastric vessels"}
            ],
            "correct":"B",
            "explanation":"The suspensory ligament of the ovary contains the ovarian vessels, lymphatics, and nerves."
          },
          {
            "topic":"Internal iliac artery",
            "question":"Which of the following is a branch of the posterior division of the internal iliac artery?",
            "choices":[
              {"label":"A","text":"Obturator artery"},
              {"label":"B","text":"Internal pudendal artery"},
              {"label":"C","text":"Superior gluteal artery"},
              {"label":"D","text":"Uterine artery"},
              {"label":"E","text":"Inferior vesical artery"}
            ],
            "correct":"C",
            "explanation":"The posterior division gives rise to the iliolumbar, lateral sacral, and superior gluteal arteries."
          },
          {
            "topic":"Female urethral lymphatics",
            "question":"The distal one-third of the female urethra primarily drains into which lymph nodes?",
            "choices":[
              {"label":"A","text":"Para-aortic nodes"},
              {"label":"B","text":"Superficial and deep inguinal nodes"},
              {"label":"C","text":"Presacral nodes"},
              {"label":"D","text":"Renal hilar nodes"},
              {"label":"E","text":"Mesenteric nodes"}
            ],
            "correct":"B",
            "explanation":"The distal one-third of the female urethra drains mainly to the superficial and deep inguinal lymph nodes."
          },
          {
            "topic":"Female urethral lymphatics",
            "question":"The proximal two-thirds of the female urethra primarily drains into which lymph nodes?",
            "choices":[
              {"label":"A","text":"Inguinal nodes only"},
              {"label":"B","text":"Axillary nodes"},
              {"label":"C","text":"Iliac and obturator nodes"},
              {"label":"D","text":"Para-aortic nodes only"},
              {"label":"E","text":"Popliteal nodes"}
            ],
            "correct":"C",
            "explanation":"The proximal two-thirds of the female urethra drains to pelvic nodes, including the iliac and obturator groups."
          },
          {
            "topic":"Bladder trigone",
            "question":"The ureteric orifices are located at which anatomical landmark within the bladder?",
            "choices":[
              {"label":"A","text":"Bladder dome"},
              {"label":"B","text":"Trigonal ridge"},
              {"label":"C","text":"Urachal remnant"},
              {"label":"D","text":"Bladder neck"},
              {"label":"E","text":"Median umbilical ligament"}
            ],
            "correct":"B",
            "explanation":"The two ureteric orifices lie at the posterolateral corners of the trigone, connected by the interureteric ridge."
          },
          {
            "topic":"Urethral diverticulum imaging",
            "question":"Which MRI sequence is particularly useful for evaluating a suspected female urethral diverticulum?",
            "choices":[
              {"label":"A","text":"T1-weighted pelvic MRI only"},
              {"label":"B","text":"T2-weighted pelvic MRI"},
              {"label":"C","text":"Diffusion imaging of the brain"},
              {"label":"D","text":"Plain abdominal radiograph"},
              {"label":"E","text":"Non-contrast chest CT"}
            ],
            "correct":"B",
            "explanation":"T2-weighted pelvic MRI provides excellent soft-tissue and fluid contrast and is useful for identifying and characterizing urethral diverticula."
          },
          {
            "topic":"External genital blood supply",
            "question":"Which artery supplies the clitoris and much of the external genitalia?",
            "choices":[
              {"label":"A","text":"Superior gluteal artery"},
              {"label":"B","text":"Internal pudendal artery"},
              {"label":"C","text":"Ovarian artery"},
              {"label":"D","text":"Inferior mesenteric artery"},
              {"label":"E","text":"Renal artery"}
            ],
            "correct":"B",
            "explanation":"The internal pudendal artery gives rise to branches supplying the perineum and external genitalia, including the clitoris."
          },
          {
            "topic":"Anterior abdominal wall blood supply",
            "question":"The inferior epigastric artery usually arises from which vessel?",
            "choices":[
              {"label":"A","text":"Internal iliac artery"},
              {"label":"B","text":"Common iliac artery"},
              {"label":"C","text":"External iliac artery"},
              {"label":"D","text":"Femoral artery"},
              {"label":"E","text":"Internal pudendal artery"}
            ],
            "correct":"C",
            "explanation":"The inferior epigastric artery arises from the external iliac artery just above the inguinal ligament and supplies the anterior abdominal wall."
          }
        ]
        $json$::jsonb
        )
    LOOP
        IF EXISTS (
            SELECT 1
            FROM public.questions
            WHERE chapter_id = v_chapter_id
              AND question_text = v_item->>'question'
        ) THEN
            CONTINUE;
        END IF;

        INSERT INTO public.questions (
            chapter_id,
            topic,
            question_text,
            difficulty,
            explanation,
            reference_text,
            is_published
        )
        VALUES (
            v_chapter_id,
            v_item->>'topic',
            v_item->>'question',
            'moderate',
            v_item->>'explanation',
            'Campbell-Walsh-Wein Urology, 13th Edition. Female pelvic anatomy.',
            true
        )
        RETURNING id INTO v_question_id;

        FOR v_choice IN
            SELECT value
            FROM jsonb_array_elements(v_item->'choices')
        LOOP
            INSERT INTO public.answer_choices (
                question_id,
                choice_label,
                choice_text,
                sort_order
            )
            VALUES (
                v_question_id,
                v_choice->>'label',
                v_choice->>'text',
                CASE v_choice->>'label'
                    WHEN 'A' THEN 1
                    WHEN 'B' THEN 2
                    WHEN 'C' THEN 3
                    WHEN 'D' THEN 4
                    WHEN 'E' THEN 5
                    ELSE NULL
                END
            )
            RETURNING id INTO v_choice_id;

            IF v_choice->>'label' = v_item->>'correct' THEN
                INSERT INTO public.question_keys (
                    question_id,
                    correct_choice_id,
                    explanation
                )
                VALUES (
                    v_question_id,
                    v_choice_id,
                    v_item->>'explanation'
                );
            END IF;
        END LOOP;

        v_inserted := v_inserted + 1;
    END LOOP;

    RAISE NOTICE 'Successfully inserted % new questions.', v_inserted;
END;
$seed$;
