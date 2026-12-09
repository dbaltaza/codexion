# Project Summary Table

> Mirror of the data embedded in `SKILL.md` (authoritative). Edit here, then
> sync to `SKILL.md` so models always get the data without reading this file.

Current common core. Ranks, languages, norms, and eval focus. Each project
links to its 🟢/🟡 concept list in `concepts.md`.

| # | Project | Lang | Norm | Goal | Key concepts (see `concepts.md`) | Eval will probe |
|---|---------|------|------|------|--------------|-----------------|
| 0 | libft | C | Norm v4 | Recode standard libc functions into a library | Pointers, memory, strings, Makefile, headers | Every function + edge cases, norm, memory leaks |
| 1 | ft_printf | C | Norm v4 | Recode printf with variadic args | Variadic functions, format parsing, buffers | `%c %s %p %x` conversions, flags, width/precision, overflow |
| 1 | get_next_line | C | Norm v4 | Read one line at a time from a fd | `read`, static variables, buffer management | EOF without newline, empty file, multiple fds, BUFFER_SIZE edge cases |
| 1 | push_swap (duo) | C | Norm v4 | Sort a stack with two stacks and limited ops | Sorting algorithms, complexity, move optimization | Minimal moves, edge cases (sorted, reversed, duplicates), complexity |
| 2 | born2beroot | Shell | Scripting | System administration VM: partitions, sudo, users, cron | Partitions, sudo config, users/groups, cron, firewall, security | Oral: WHY each config choice — not just the config |
| 2 | python piscine (mod 00-10) | Python | flake8/mypy | Intro Python modules (2026 update: reinforced type hints, OOP, exceptions, lists, generators, comprehensions) | Syntax, types, strings, lists, dicts, OOP, modules, errors | flake8/mypy clean, concepts understood deeply |
| 2 | a-maze-ing | Python | flake8/mypy | Maze generator + solver, efficient algorithms, clean design | Pathfinding (BFS/DFS/A*), algorithmic efficiency, code structure | Complexity, choice of algorithm, clean OOP design |
| 3 | call-me-maybe | Python | flake8/mypy | Constrained decoding to guarantee 100% parsable JSON function calls (qwen3-06b) | LLM output, constrained/grammar decoding, JSON parsing | Guaranteed parseability, prompt handling, error cases |
| 3 | codexion | C | Norm v4 | Improved philosophers — now coders with USB dongles | Threads, mutexes, deadlock/starvation, synchronization, race conditions | Race conditions, deadlock prevention, thread safety, norm |
| 3 | fly-in | Python | flake8/mypy | Multi-agent drone routing simulator | Graph algorithms, OOP, concurrency, zone occupancy, deadlock/bottleneck avoidance | Minimal turns, conflict resolution, deadlock prevention, performance |
| 4 | pac-man | Python | flake8/mypy | Recreate Pac-Man | Game loop, input, collision, rendering, OOP, ghost AI | Game logic correctness, structure, typing, edge cases |
| 4 | rag against the machine | Python | flake8/mypy | RAG system answering questions about codebases | Chunking, retrieval (TF-IDF/BM25), evidence-based answers | Retrieval quality, chunking strategy, evidence grounding |
| 4 | netpractice | — | — | Networking exercises | IP/CIDR, subnetting, routing tables | Correct subnetting and routing logic |
| 5 | agent smith | Python | flake8/mypy | Agentic framework solving coding challenges autonomously | Code agents, MCP, sandboxed execution, iterate until solution | Agent loop design, sandbox safety, MCP usage, reasoning |
| 5 | the answer protocol (pairs) | Rust/Go/C++/Java/C# | project | RFC 42TAP TCP server + CLI + GUI clients | Networking, RFC/ABNF, concurrency, protocol design, item economy | RFC compliance, error handling, concurrency, both clients work |
| 5 | inception | Docker | config | Dockerized system infrastructure | Docker, docker-compose, containers, networking, volumes | Dockerfile quality, container isolation, networking, setup works |
| 6 | ft_transcendence | any | project | Free-choice web app | Full-stack, frameworks, websockets, security, auth, project mgmt | Choice justified, security, real-time features, architecture |

## Exams
| # | Lang | Style | Concepts (see `concepts.md`) |
|---|------|-------|------------------------------|
| Exam 02 | C | Exam classic exercises, norm NOT required | Rank 02 section |
| Exam 03 | Python | Easy/medium LeetCode-style: valid brackets, palindrome, reverse/rotate lists | Rank 03 section |
| Exam 04-06 | Python | LeetCode-style, harder | TBD |

## Common eval questions pattern (any project)
- "What happens when the input is empty / invalid / huge?"
- "I pass a non-existing file — does your program fail?" (unhandled = critical)
- "Why did you choose this data structure / algorithm?"
- "Explain the flow from start to finish."
- "What are the limitations you know about?"
- "How would you make it faster / cleaner / safer?"