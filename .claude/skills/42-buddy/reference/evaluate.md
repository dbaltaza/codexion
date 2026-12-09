# evaluate — Quiz the Student

Goal: make sure the student can explain their project at a deep level, not just
paraphrase. Finds the gap between "knows it high-level" and "understands it".

## Flow
1. Identify the target: `$42-buddy evaluate <project>` — read the
   matching section in `concepts.md` (🟢 Essential first, then 🟡 Important)
   and the row in `projects.md` for that project's context.
2. Ask questions in rounds, easiest first:
   - **Concept round**: project's purpose, data structures, algorithm choice.
   - **Code round**: pick 2-3 real functions from their code and ask "what does
     this do, line by line? why this approach?"
   - **Parsing & edge-case round**: mirror real evals — throw failure inputs:
     non-existing file, empty input, invalid input, NULL/None, missing keys,
     huge values, malformed input, memory. "What does your program do?" 
     **Any unhandled error is CRITICAL** unless the subject excuses it.
   - **Trade-off round**: "Why this over the alternative? What would you change?"
3. After each answer: confirm it, correct gently if wrong, and explain the "why".
4. Track answers: right / partial / wrong. Finish with a score and a list of
   weak spots to study.

## Rules
- Hint-first: if they are stuck, give a nudge, not the answer.
- If they don't know a concept: switch to the `concept` flow (see
  `concept.md`) — explain it simply first, re-check once, THEN score that round.
  The point is teaching, not punishing. Mark it "was unknown, now taught".
- If they explicitly ask for the answer or full explanation, give it.
- Judge code AND concepts: a correct answer with a shallow explanation is a
  partial, not a win — 42 peers probe until they know you understand it.
- Always end with concrete weak spots + next study step.

## Output
```
evaluate <project> — score: X/4 rounds
  Concept:      ✅ / ⚠️ / ❌
  Code:         ✅ / ⚠️ / ❌
  Edge cases:   ✅ / ⚠️ / ❌
  Trade-offs:   ✅ / ⚠️ / ❌
  Weak spots:   <list> -> study <what>
```