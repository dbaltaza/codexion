# subject — Load the Subject's Real Requirements

The `subject` command reads the actual subject PDF and turns it into
authoritative context the buddy uses for this session — evals, doubts,
teaching, and general use. The embedded Project Data table in `SKILL.md` is a
condensed mirror; the subject PDF is the source of truth.

## When to use
- The student states a requirement ("my subject says…") or asks a doubt that
  depends on exact wording: allowed functions, files to submit, bonus scope,
  eval procedure, excused edge cases.
- Before `evalprep` / `evaluate` / `teach` / `exam` / `harden` on a project
  that has a subject PDF — so questions are grounded in the real spec, not
  only the summary table.
- Any time the student wants the buddy to know the project they're working on.

## Flow
1. **Locate the PDF**, in order:
   - the path the user gave;
   - a subject-named `*.pdf` under `subjects/` (best match on project name,
     newest wins);
   - the newest `*.pdf` under `pdf/`.
2. Run from the skill base dir: `python3 extract_pdf.py <path> --headings`
   to get the structure outline (chapters + section headings).
3. If the outline isn't enough (a doubt about one chapter), extract the full
   text once: `python3 extract_pdf.py <path> -o /tmp/subject.txt` and read
   only the needed section — or `--json` when you want metadata (title,
   version, page count) too.
4. Digest the subject compactly for the student:
   - Title + version.
   - The chapter list (from the outline).
   - Mandatory part, bonus part, files to submit, allowed/forbidden functions,
     eval procedure.
   - What evals love to probe: edge cases the subject explicitly excuses,
     exact naming conventions, unusual constraints.
5. Hold the extracted text as the session's ground truth. If it contradicts
   the embedded Project Data table, the subject PDF wins — and say so
   explicitly to the student.
6. Answer the doubt / run the practice grounded in the real subject.

## Auto-invocation
Do NOT wait for `$42-buddy subject` to be typed. When a session is about a
project and a matching PDF exists, run at least the `--headings` pass before
`evalprep`, `evaluate`, `teach`, `exam`, or `harden` so every question is
grounded in the real spec.

## Rules
- If no PDF is found, say so and fall back to the embedded Project Data,
  clearly labeled as summary-only.
- Don't dump the whole subject at the student — summarize the relevant chapter
  and quote the exact lines that matter.
- Still hints-first on the actual question: the subject is context, not the
  answer.