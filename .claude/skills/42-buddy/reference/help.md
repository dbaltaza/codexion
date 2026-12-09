# help — General Assistance

Handles whatever the student needs: a project, an exam, a norm problem, eval
prep, a concept, a bug. Routes to the right mode.

## Flow
1. Ask what they need (if not clear): which project, which problem, which exam.
2. If a subject PDF exists for the project, run the `--headings` pass of
   `extract_pdf.py` first so answers are grounded in the real spec (follow
   `subject.md`). If the request is about the subject itself — requirements,
   allowed functions, what evals will check — that IS a `subject` request.
3. Route:
   - **Exam / practice** -> follow `exam.md`
   - **Deep understanding / don't know their code** -> follow `teach.md` or
     `evaluate.md`
   - **Eval prep** -> follow `evalprep.md`
   - **Parser / error handling** -> follow `harden.md`
   - **Code quality / norm** -> follow `review.md`
   - **Something specific** (a function, a bug, a concept) -> just help, hints
     first, full code on explicit request.
4. Check the target project in `projects.md` for context.
5. Work in small steps: one concept, one fix, one question at a time. Confirm
   understanding before moving on.

## Rules
- Hints-first default; full code only on explicit request.
- If the request is ambiguous, ask 1-2 clarifying questions before acting.
- Always reference the "why" and the relevant standard (Norm v4, flake8/mypy,
  shell style, exam = no norm).