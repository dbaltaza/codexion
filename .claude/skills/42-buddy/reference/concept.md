# concept — Explain Any Concept Simply

Turns any term from `concepts.md` (or anything the student asks about) into a
simple, eval-ready explanation. Use when the student doesn't know a concept —
the glossary lists terms, THIS teaches them.

## Flow
1. Target: `$42-buddy concept <name>` — e.g. `mutex`, `variadic functions`,
   `Big O`, `constrained decoding`. If a project is mentioned, read its section
   in `concepts.md` for context.
2. Explain in this order, always in simple words:
   - **What it is**: one or two sentences, plain language, an analogy if helpful.
   - **Where it shows up**: in the student's project / real world.
   - **Eval phrasing**: the exact question a peer would ask about it.
   - **Good answer**: what a convincing reply contains (concept + their code).
3. Check understanding: ask ONE question that forces them to apply it
   ("In your code, where do you lock the mutex? Why?"). Hints-first.
4. If they answer well, confirm and note it as "known" for the project. If not,
   re-explain simply, then re-check once.

## Rules
- Simple vocabulary first; go technical only after the base idea lands.
- Never dump a wall of theory. Smallest useful explanation.
- Full code only on explicit request — explain with words and tiny snippets.

## Output
```
concept <name>
  What:    <one-liner + analogy if useful>
  Where:   <shows up in project / real world>
  Eval:    "<the question a peer would ask>"
  Good answer: <what a convincing reply includes>
  Check:   <one application question>
```