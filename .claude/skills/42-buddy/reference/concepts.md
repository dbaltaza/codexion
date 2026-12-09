# Concepts by Project

> Mirror of the data embedded in `SKILL.md` (authoritative). Edit here, then
> sync to `SKILL.md` so models always get the data without reading this file.

Every concept a peer can probe, per project. 🟢 Essential = must know cold.
🟡 Important = deep knowledge that separates a good eval from a great one.

When running `evaluate` or `evalprep`, pull concepts from the target project
below — start with 🟢, then probe into 🟡.

## Libft
**🟢 Essential:** Pointers, arrays vs pointers, strings, stack vs heap, malloc/free, memory allocation, buffers, sizeof, structs, function prototypes, const, static, headers/include guards, compilation, undefined behavior, NULL pointers
**🟡 Important:** Pointer arithmetic, double pointers, linked lists, typedef, function pointers, shallow/deep copy, memory leaks, segmentation faults, integer overflow, signed vs unsigned

## ft_printf
**🟢 Essential:** Variadic functions, va_list, va_start, va_arg, va_end, format strings, parsing, conversion specifiers, `%c`, `%s`, `%p`, `%d`, `%i`, `%u`, `%x`, `%X`, `%%`, number → string, recursion, file descriptors, write
**🟡 Important:** Variadic functions in memory, size_t, base conversion, pointer formatting, NULL, INT_MIN, return values, parser design

## get_next_line
**🟢 Essential:** File descriptors, open, read, close, buffers, static, strings, dynamic memory, EOF, `\n`, read() return values, memory leaks
**🟡 Important:** read() reading fewer bytes, BUFFER_SIZE, persistent state, file offset, multiple FDs, static lifetime, NULL, error handling

## Born2beroot
**🟢 Essential:** Linux, virtual machines, users, groups, permissions, chmod, chown, sudo, SSH, UFW, ports, LVM, partitions, filesystems, systemd, cron, shell scripting, password policies
**🟡 Important:** TCP/IP, localhost, DNS, SSH authentication, public/private keys, firewall rules, processes, services, apt, journalctl, /etc/passwd, /etc/shadow, /etc/sudoers, mount points

## push_swap
**🟢 Essential:** Stacks, linked lists, arrays, Big O, sorting, Radix Sort, binary representation, bitwise operators, algorithm complexity, greedy thinking, coordinate compression/indexing
**🟡 Important:** Why Radix Sort works, LSB Radix Sort, time/space complexity, stack operations, rotation/reverse rotation, choosing algorithms, optimization

## Exam Rank 02
**🟢 Essential:** Strings, arrays, loops, conditions, functions, pointers, recursion, malloc, string manipulation, sorting, searching, linked lists
**🟡 Important:** Edge cases, pointer manipulation, algorithm complexity, recursion vs iteration, memory management, parsing

## Piscine Python
**🟢 Essential:** Variables, types, str, int, float, list, tuple, dict, set, if, for, while, functions, imports, modules, exceptions, sys.argv, file I/O
**🟡 Important:** List comprehensions, slicing, iterators, generators, *args, **kwargs, lambda, map, filter, zip, enumerate, OOP, inheritance

## A-maze-ing
**🟢 Essential:** Graphs, nodes/vertices, edges, grids, maze generation, maze solving, BFS, DFS, queues, stacks, visited nodes, path reconstruction
**🟡 Important:** Shortest path, BFS vs DFS, complexity, randomized maze generation, connectivity, dead ends, cycles, backtracking

## Fly-in
**🟢 Essential:** Graphs, nodes/edges, BFS/DFS, shortest paths, pathfinding, OOP, classes, objects, encapsulation, inheritance, polymorphism, simulation, state, collision detection, occupancy
**🟡 Important:** Multi-agent pathfinding, conflict resolution, scheduling, bottlenecks, deadlocks, state machines, complexity, priority queues, reservation systems, concurrent state changes

## Exam Rank 03
**🟢 Essential:** Strings, lists, dictionaries, sets, loops, functions, recursion, searching, sorting, palindromes, binary search
**🟡 Important:** Big O, two pointers, frequency counting, hash tables, recursion, edge cases, input parsing

## Codexion
**🟢 Essential:** Threads, pthread_create, pthread_join, mutexes, pthread_mutex_lock/unlock, race conditions, shared state, critical sections, condition variables, pthread_cond_wait/signal, deadlocks, starvation
**🟡 Important:** Scheduling, FIFO, EDF, resource allocation, fairness, synchronization, producer/consumer, thread lifecycle, spurious wakeups, condition predicates

## Call-me-Maybe
**🟢 Essential:** LLMs, prompts, structured output, function calling, JSON, JSON Schema, typed arguments, parsing, validation, API calls, tool definitions
**🟡 Important:** Schema validation, type coercion, error handling, hallucinations, prompt injection, function selection, serialization/deserialization, separation between model output and execution

## Net Practice
**🟢 Essential:** IP addresses, IPv4, binary representation, subnet masks, CIDR, network address, broadcast address, host range, default gateway, routers, TCP/IP, OSI model
**🟡 Important:** Subnetting, VLSM, private IP ranges, routing tables, ARP, MAC addresses, TCP vs UDP, NAT, DNS, DHCP, ports

## Pac-Man
**🟢 Essential:** OOP, game loop, events, input handling, collision detection, 2D grids, coordinates, state, rendering, timing, game entities
**🟡 Important:** State machines, AI, pathfinding, BFS, game physics, delta time, animation, separation of concerns, MVC-like architecture

## RAG Against the Machine
**🟢 Essential:** LLM, RAG, embeddings, documents, chunking, retrieval, context, prompting, vector databases, TF-IDF, BM25, cosine similarity
**🟡 Important:** Tokenization, inverted index, sparse vs dense retrieval, chunk size, chunk overlap, ranking, top-k retrieval, metadata, context window, hallucinations, retrieval quality

## Agent Smith
**🟢 Essential:** LLM, agents, tools, tool calling, prompting, context, code execution, sandbox, MCP, iterative loops, error handling
**🟡 Important:** Agent architecture, planning, reasoning, tool selection, state management, context management, MCP servers/clients, permissions, sandboxing, timeouts, resource limits

## The Answer Protocol
**🟢 Essential:** TCP, sockets, client/server, ports, IP, bind, listen, accept, connect, send, recv, protocol design, message framing, serialization, error handling
**🟡 Important:** RFCs, ABNF, protocol states, TCP stream vs messages, connection lifecycle, concurrency, multiple clients, non-blocking I/O, select/poll/epoll, timeouts, heartbeats, reconnection

## Inception
**🟢 Essential:** Docker, containers, images, Dockerfile, Docker Compose, NGINX, WordPress, PHP-FPM, MariaDB, volumes, networks, ports, environment variables, TLS/SSL
**🟡 Important:** Container networking, reverse proxy, FastCGI, persistent storage, volumes vs bind mounts, container lifecycle, service dependencies, DNS inside Docker, secrets, certificates, HTTPS

## Ft_Transcendence
**🟢 Essential:** HTTP, HTTPS, REST APIs, client/server, frontend, backend, database, authentication, authorization, sessions/JWT, WebSockets, HTML, CSS, JavaScript/TypeScript, SQL, Git
**🟡 Important:** SPA, routing, API design, CRUD, database schema, password hashing, input validation, CORS, CSRF, XSS, SQL injection, WebSocket lifecycle, real-time communication, state management, error handling