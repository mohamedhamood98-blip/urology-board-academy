# UroExpert AI — deployment and review
This is an independent educational module; it never writes to the original published question bank. All generated medical explanations and original practice questions are pending until an authorized human scientific reviewer approves them. The administrator must ensure the reviewer is medically qualified. This is not a clinical decision tool.
 
## Production prerequisites
1. Verify the existing project schema and authorization RPC against the function's queries, take a database backup and apply the additive migration `supabase/migrations/202612260001_uroexpert_ai.sql` in staging first.
2. Deploy `supabase/functions/uroexpert-ai/index.ts` as the Supabase Edge Function named `uroexpert-ai`. Keep JWT protection enabled, and keep the function's explicit authenticated-user verification. Set `UROEXPERT_ORIGIN` if the production frontend origin is different from the default GitHub Pages origin.
3. Set `OPENAI_API_KEY` and `OPENAI_MODEL` in Supabase Edge Function secrets. Select a Responses API model supporting strict JSON Schema outputs. Never put secrets in HTML, Git, logs or chat. Default Supabase server credentials must stay server-side.
4. Ensure the privacy notice and licenses permit processing question text and source excerpts via the chosen model provider. Do not submit patient records, identifying information, or unlicensed material. User activity is used only within Supabase to calculate the study plan.
5. As an authorized medical reviewer, add vetted, licensed excerpts with exact title, HTTPS source link, publication/guideline date, and authorization basis. The app does not scrape third-party publications. Review each generated draft against the evidence and recorded answer, document approval or rejection. A model response is not scientific validation.
6. Run authenticated student and reviewer integration tests (including cross-account isolation, no answer before recorded attempt, lack of sources, source dates, rejected/pending drafts, mobile and bilingual flows). Confirm the current production schema and actual API model before merging and publishing.
 
## Limits and implementation notes
Daily model-related requests are limited to 12 per user and 100 globally (UTC, configurable in migration). Output capped at 2,500 tokens per generation. The study plan uses up to 300 recent attempts and latest answer per question, ranked by topic error fraction; it is not a clinical recommendation. No generated content enters the published bank. Search matches only active reviewed excerpts. Arabic and English supported; source titles stay in their original language. AI requests require online access; prior study/offline modes remain independent.
 
## Local checks
Run `node tests/ai-security-test.cjs` and the existing frontend tests. These are mock/static checks, not certification of a live database or model response. Confirm the deployment, licensing, model charges and scientific review before learner rollout.
