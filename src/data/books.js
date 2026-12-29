// Written explanations ("books") shown in the Books section. Each book is a
// page under public/book-content/ (sharing book.css and book.js there) and covers one or more chapters
// of a subject: `chapters` maps a chapter name (exactly as in
// shared/syllabusChapters*.js) to the section of the page it opens at ('' = top).
// Every chapter without a book here shows "Explanation coming soon".
export const BOOKS = [
  {
    id: 'cs-boolean-algebra',
    branch: 'CS',
    subject: 'Digital Logic',
    title: 'Boolean algebra, made simple',
    file: '/book-content/cs/digital-logic/boolean-algebra.html',
    chapters: { 'Boolean Algebra': '', 'K-Maps': 'kmap' },
    summary: 'Laws, gates, De Morgan, XOR, duality, canonical forms, counting functions, NAND/NOR, K-maps and prime implicants, in plain words with diagrams.',
    stats: ['11 chapters', 'Trick sheet', '28 solved questions']
  },
  {
    id: 'cs-number-systems',
    branch: 'CS',
    subject: 'Digital Logic',
    title: 'Number systems, made simple',
    file: '/book-content/cs/digital-logic/number-systems.html',
    chapters: { 'Number Systems': '' },
    summary: 'Bases and conversions, unknown-base equations, signed numbers and overflow, BCD and Gray codes, fixed point, IEEE 754 and float arithmetic, endianness and Booth\'s algorithm, in plain words with diagrams.',
    stats: ['11 chapters', 'Trick sheet', '33 solved questions']
  },
  {
    id: 'cs-combinational-circuits',
    branch: 'CS',
    subject: 'Digital Logic',
    title: 'Combinational circuits, made simple',
    file: '/book-content/cs/digital-logic/combinational-circuits.html',
    chapters: { 'Combinational Circuits': '' },
    summary: 'Reading gate circuits, adders and subtractors, ripple-carry and carry look-ahead adders, multiplexers and functions built with them, decoders, encoders, ROM and PLA, memory chip selection and hazards, in plain words with diagrams.',
    stats: ['10 chapters', 'Trick sheet', '32 solved questions']
  },
  {
    id: 'cs-sequential-circuits',
    branch: 'CS',
    subject: 'Digital Logic',
    title: 'Sequential circuits, made simple',
    file: '/book-content/cs/digital-logic/sequential-circuits.html',
    chapters: { 'Sequential Circuits': '' },
    summary: 'Latches and flip-flops, excitation tables and conversions, analysing clocked circuits, shift registers, ring and Johnson counters, ripple and synchronous counters, Moore and Mealy machines, state minimisation and timing, in plain words with diagrams.',
    stats: ['11 chapters', 'Trick sheet', '34 solved questions']
  },
  {
    id: 'cs-coa-memory',
    branch: 'CS',
    subject: 'Computer Organization & Architecture',
    title: 'Memory and caches, made simple',
    file: '/book-content/cs/coa/memory.html',
    chapters: { 'Memory Organization': '' },
    summary: 'The memory hierarchy, splitting an address into tag, index and offset, direct, set-associative and fully associative mapping, tag directories, replacement and the three kinds of miss, write policies, average access time, two-level caches, CPI, loops over arrays, building memory from chips, interleaving and DRAM refresh, in plain words with diagrams.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-coa-pipelining',
    branch: 'CS',
    subject: 'Computer Organization & Architecture',
    title: 'Pipelining, made simple',
    file: '/book-content/cs/coa/pipelining.html',
    chapters: { 'Pipeline Organization': '' },
    summary: 'Stages and the clock, the time for n instructions, speedup, efficiency and throughput, splitting stages, stalls and CPI, Amdahl’s law, structural, data and control hazards, RAW, WAR and WAW, operand forwarding, multi-cycle stages, branch penalties and delayed branches, the pipeline and memory, and reservation tables with MAL, in plain words with diagrams.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-coa-cpu',
    branch: 'CS',
    subject: 'Computer Organization & Architecture',
    title: 'The CPU and its control unit, made simple',
    file: '/book-content/cs/coa/cpu-control.html',
    chapters: { 'CPU Organization': '', 'Control Unit Design': 'control' },
    summary: 'Registers and buses, the instruction cycle and interrupts, instruction formats and field sizes, expanding opcodes, addressing modes and memory accesses, branches and offsets, the stack and return addresses, tracing programs, the ISA and RISC versus CISC, CPI and MIPS, single-bus and three-bus datapaths, hardwired and microprogrammed control, and nanoprogramming, in plain words with diagrams.',
    stats: ['14 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-coa-io',
    branch: 'CS',
    subject: 'Computer Organization & Architecture',
    title: 'Disks and I/O, made simple',
    file: '/book-content/cs/coa/io-disk.html',
    chapters: { 'Secondary Memories': '', 'IO Organization': 'io' },
    summary: 'Kinds of storage and their speeds, how a disk is built and its capacity, seek time, rotational delay and transfer time, disk addresses and block numbers, reading files kept together or spread out, disk scheduling with FCFS, SSTF, SCAN, LOOK, C-SCAN and C-LOOK, I/O modules and ports, memory-mapped and isolated I/O, polling, interrupts and their priority, vectored interrupts and daisy chains, DMA with burst and cycle-stealing modes, and how the three ways of moving data compare, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-coa-arithmetic',
    branch: 'CS',
    subject: 'Computer Organization & Architecture',
    title: 'Computer arithmetic, made simple',
    file: '/book-content/cs/coa/arithmetic.html',
    chapters: { 'Computer Arithmetic': '' },
    summary: 'Signed and unsigned numbers in a register, the ALU and its N, Z, C and V flags, overflow in addition and subtraction, ripple-carry, carry look-ahead, carry-select and carry-save adders and their delays, shift-and-add and array multipliers, Booth’s algorithm and bit-pair recoding, restoring and non-restoring division, the IEEE 754 formats, converting to and from floats, float addition and multiplication, and rounding with guard, round and sticky bits, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-pds-arrays',
    branch: 'CS',
    subject: 'Programming & Data Structures',
    title: 'Arrays, made simple',
    file: '/book-content/cs/pds/arrays.html',
    chapters: { 'Arrays': '' },
    summary: 'How C stores an array and finds any element, array names and pointer arithmetic, strings and the null character, row-major and column-major order, 2D and 3D arrays in C, arrays of pointers and pointers to arrays, triangular, tridiagonal and sparse matrices, linear and binary search, the largest and smallest elements, subarray sums with Kadane’s algorithm and prefix sums, rotating, transposing and sorting in place, sorted matrices and Young tableaux, and what each operation costs, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-pds-stacks-lists',
    branch: 'CS',
    subject: 'Programming & Data Structures',
    title: 'Stacks, queues and linked lists, made simple',
    file: '/book-content/cs/pds/stacks-queues-lists.html',
    chapters: { 'Stacks & Queues': '', 'Linked Lists': 'lists' },
    summary: 'Stacks and their array code, which orders a stack can print and the Catalan numbers, infix, prefix and postfix with conversion and evaluation, expression trees, bracket checking, recursion and the call stack, the next greater element, queues and circular queues, deques, priority queues and binary heaps, queues built from stacks and stacks built from queues, linked lists in C with insertion and deletion, reversing a list, finding its middle or a loop, merging sorted lists, doubly linked and circular lists, linked stacks and queues, and what each operation costs, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-pds-trees',
    branch: 'CS',
    subject: 'Programming & Data Structures',
    title: 'Trees, search trees and heaps, made simple',
    file: '/book-content/cs/pds/trees.html',
    chapters: { 'Trees': '' },
    summary: 'Tree words, binary trees and how many nodes fit in a given height, full, complete and perfect trees, preorder, inorder, postorder and level order, rebuilding a tree from two of its lists, recursive tree code in C, binary search trees with search, insertion, successor and deletion, what BST operations cost, AVL trees and their rotations, binary heaps in an array, heap insertion, deletion and building in linear time, counting tree shapes, BSTs and heaps, expression trees, and distances and the diameter, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-pds-graphs',
    branch: 'CS',
    subject: 'Programming & Data Structures',
    title: 'Graphs, BFS and DFS, made simple',
    file: '/book-content/cs/pds/graphs.html',
    chapters: { 'Graphs': '' },
    summary: 'Graph words, degrees and the handshake rule, storing a graph as an adjacency matrix or adjacency lists, breadth first search and the shortest paths and levels it finds, which visiting orders BFS can give, depth first search with discovery and finish times, tree, back, forward and cross edges, connected components, cycles and two-colouring, topological order by Kahn’s method and by DFS, strongly connected components, cut vertices and bridges, shortest paths with weights, and what each job costs with a matrix or with lists, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-pds-hashing',
    branch: 'CS',
    subject: 'Programming & Data Structures',
    title: 'Hashing, made simple',
    file: '/book-content/cs/pds/hashing.html',
    chapters: { 'Hashing': '' },
    summary: 'Hash tables and home slots, good and bad hash functions (division, multiplication, folding, strings), the load factor and the chance questions GATE asks about empty slots and collisions, chaining with exact search costs, open addressing with DELETED marks, linear probing and clustering, which insertion orders give a table, quadratic probing and double hashing, the expected number of probes, rehashing and dynamic hashing, universal and perfect hashing, and when a hash table is the right tool, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-pds-c-programming',
    branch: 'CS',
    subject: 'Programming & Data Structures',
    title: 'Programming in C, made simple',
    file: '/book-content/cs/pds/c-programming.html',
    chapters: { 'Programming Languages': '' },
    summary: 'What a variable really holds (sizes, signed and unsigned, integer and real division, conversions and casts), operators with precedence, ++, short-circuits and bit tricks, loops and switch with fall-through, functions and call by value, pointers, arrays and pointer arithmetic, two-dimensional arrays in memory, strings, scope and static variables, the stack and the heap with malloc and free, recursion, counting calls and building tables, and reading a function to say what it computes, worked through on 90 past GATE questions, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-algorithms-time-complexity',
    branch: 'CS',
    subject: 'Algorithms',
    title: 'Time complexity and recurrences, made simple',
    file: '/book-content/cs/algorithms/time-complexity.html',
    chapters: { 'Algorithm Analysis & Asymptotic Notations': '' },
    summary: 'Counting the steps of an algorithm and its best, average and worst case, how fast functions grow and how to order them by taking logs, O, Ω, Θ, o and ω with c and n₀, counting the passes of nested loops with sums, loops that double, halve or take square roots, turning recursive code into a recurrence, solving recurrences by unrolling, by recursion trees and with the master theorem, square-root recurrences by a change of variable, amortized cost (doubling arrays, multipop stacks and binary counters), reading what a piece of code computes from a trace and an invariant, and the costs of the standard algorithms, with each of the 83 past GATE questions on the chapter answered, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-algorithms-divide-conquer',
    branch: 'CS',
    subject: 'Algorithms',
    title: 'Divide and conquer, made simple',
    file: '/book-content/cs/algorithms/divide-conquer.html',
    chapters: { 'Divide & Conquer': '' },
    summary: 'The three steps of divide and conquer and the recurrences they lead to, binary search with its probe counts, decision tree and lower bound, the bugs GATE plants in it and how to write it safely, boundaries, peaks of bitonic arrays, rotated arrays and square roots, merging two lists and the best order to merge many, merge sort with its exact comparison counts and void merges, counting inversions, quicksort with its partition, best, worst and average cases and random pivots, quickselect and the median of medians, the maximum and minimum in ⌈3n/2⌉ − 2 comparisons and the second largest by a tournament, Karatsuba’s and Strassen’s methods and fast powers, the maximum subarray, and when divide and conquer goes wrong, with each of the 21 past GATE questions on the chapter answered and 9 more on the same algorithms, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-algorithms-greedy',
    branch: 'CS',
    subject: 'Algorithms',
    title: 'Greedy algorithms, made simple',
    file: '/book-content/cs/algorithms/greedy.html',
    chapters: { 'Greedy Method': '' },
    summary: 'When a greedy choice is safe and how to break one with a small example, activity selection and the number of halls, shortest job first, jobs with deadlines and profits, earliest deadline first, the fractional and 0/1 knapsack, Huffman codes and the best order to merge files, minimum spanning trees with the cut and cycle rules, Kruskal’s and Prim’s algorithms step by step, counting minimum spanning trees and finding missing weights, Dijkstra’s algorithm and how negative edges fool it, Bellman–Ford with negative cycles and paths of at most k edges, shortest and longest paths in a DAG, breadth first search, and what survives when every weight changes, with each of the 48 past GATE questions on the chapter answered and 4 more on the same algorithms, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-algorithms-dynamic-programming',
    branch: 'CS',
    subject: 'Algorithms',
    title: 'Dynamic programming, made simple',
    file: '/book-content/cs/algorithms/dynamic-programming.html',
    chapters: { 'Dynamic Programming': '', 'Optimal Binary Search Trees': 'obst' },
    summary: 'Why plain recursion repeats work and how a table fixes it, memoization and filling a table bottom-up, counting stairs, routes and strings, the 0/1 knapsack and subset sum, cutting a rod, paying with coins and counting the ways, longest common subsequence with all its walks, the order to fill a table in, edit distance, longest increasing subsequence and the best stretch of an array, the order to multiply a chain of matrices, optimal binary search trees with Knuth’s rule, Bellman–Ford rounds and paths in a DAG, Floyd–Warshall step by step, and how to spot a dynamic programming question, with each of the 25 past GATE questions on the chapter answered and 4 more on the same algorithms, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-algorithms-miscellaneous',
    branch: 'CS',
    subject: 'Algorithms',
    title: 'Sorting, searching and NP-completeness, made simple',
    file: '/book-content/cs/algorithms/miscellaneous.html',
    chapters: { 'Miscellaneous Topics': '' },
    summary: 'Inversions and what sorting questions count, stable, in-place and adaptive sorts, bubble sort with and without the early-exit flag, selection sort with its swaps and cycles, insertion sort and nearly sorted lists, which sort suits which list, why comparison sorts need n log n comparisons and how counting sort and radix sort avoid it, linear and binary search, the smallest and largest together in ⌈3n/2⌉ − 2 comparisons and the second largest by a knockout tournament, P, NP, NP-complete and NP-hard, reductions between independent set, vertex cover and clique, hard problems and their easy cousins such as 2-SAT, Euler circuits and 2-colouring, design methods, backtracking on 4 queens and Horner’s rule, and short recaps of graph search and hashing, with each of the 64 past GATE questions on the chapter answered, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-cn-layers-ethernet',
    branch: 'CS',
    subject: 'Computer Networks',
    title: 'Network layers, delays and Ethernet, made simple',
    file: '/book-content/cs/networks/layers-ethernet.html',
    chapters: { 'Concept of Layering': '', 'Ethernet': 'mac' },
    summary: 'How long a packet takes to cross a link, with transmission and propagation delay and the bits a link holds, the OSI and TCP/IP layers and the unit of data at each, which layers hosts, routers and switches run and how often a packet visits each, circuit and packet switching, store and forward over many links with the (n + k − 1) rule and the best packet size, bit rate, baud rate and Manchester coding, ALOHA and its vulnerable time, CSMA and CSMA/CD with the smallest frame and the longest cable, binary exponential backoff, the Ethernet frame and its padding, token ring latency and efficiency, Wi-Fi with hidden terminals and RTS/CTS, learning switches, collision and broadcast domains and the spanning tree, and MAC addresses with ARP, with each of the 29 past GATE questions on the two chapters answered and 5 more on the same ideas, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-cn-error-flow',
    branch: 'CS',
    subject: 'Computer Networks',
    title: 'Error control and flow control, made simple',
    file: '/book-content/cs/networks/error-flow.html',
    chapters: { 'Error Control': '', 'Flow Control': 'flow' },
    summary: 'How a receiver finds where each frame starts, with byte and bit stuffing, burst errors, parity, two-dimensional parity and the Internet checksum, Hamming distance and how many errors a code can detect or correct, the Hamming code with its check bits and the wrong-bit finder, CRC division with a quick shortcut for some generators and the errors a CRC is sure to catch, stop-and-wait and its efficiency, ARQ with timers, sequence numbers and lost ACKs, sliding windows and the window that keeps a link busy, Go-Back-N and Selective Repeat with the sequence numbers each needs, and wrap-around with TCP’s byte numbers and window scaling, with 28 of the 42 past GATE questions on the two chapters worked in full and short answers for the other 14, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-cn-ip',
    branch: 'CS',
    subject: 'Computer Networks',
    title: 'IP addresses and the IP header, made simple',
    file: '/book-content/cs/networks/ip.html',
    chapters: { 'IP Addresses': '', 'IP Header': 'header' },
    summary: 'How an IPv4 address is written in binary and dotted decimal, the classes with their special and private addresses, masks with network and broadcast addresses and a shortcut for block sizes, subnetting and the same-subnet test, CIDR blocks that must start at a multiple of their size, splitting a block and choosing one for a customer, route aggregation, longest prefix match and how to count subnets, ARP, DHCP, ICMP with traceroute, and NAT, the IPv4 header field by field with a decoded example and its checksum, what a router changes, fragmentation with offsets and the MF and DF flags, reading a fragment and cutting a datagram twice, and IPv6 in brief, with 38 of the 44 past GATE questions on the two chapters worked in full and short answers for the other 6, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-cn-routing',
    branch: 'CS',
    subject: 'Computer Networks',
    title: 'Routers and routing algorithms, made simple',
    file: '/book-content/cs/networks/routing.html',
    chapters: { 'Routers & Routing Algorithms': '' },
    summary: 'What a router does and how forwarding differs from routing, least-cost paths and sink trees, Dijkstra’s algorithm worked by hand, link state routing with its link state packets, sequence numbers and flooding, the Bellman–Ford equation and distance vector routing in rounds, how to spot the links that carry no traffic, count to infinity, split horizon and poisoned reverse and where they fail, link state against distance vector, hierarchical routing and autonomous systems with RIP, OSPF and BGP, and the leaky bucket and the token bucket with burst times, with 13 of the 19 past GATE questions on the chapter worked in full and short answers for the other 6, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-cn-tcp-udp',
    branch: 'CS',
    subject: 'Computer Networks',
    title: 'TCP and UDP, made simple',
    file: '/book-content/cs/networks/tcp-udp.html',
    chapters: { 'TCP, UDP': '' },
    summary: 'Ports and sockets and how a host hands each segment to the right program, the UDP header and its checksum added by hand, the TCP header field by field, sequence and acknowledgement numbers counted byte by byte, the three-way handshake and how initial sequence numbers are chosen, closing a connection with FIN, half-close and TIME-WAIT, the state diagram, the socket calls of a client and a server, flow control with the receiver’s window and window scaling, round-trip estimates and timeouts with Karn’s rule and backoff, slow start and congestion avoidance round by round, timeouts and three duplicate ACKs in Tahoe and Reno, AIMD, and how a browser fetches a web page over TCP, with 32 of the 46 past GATE questions on the chapter worked in full and short answers for the other 14, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-cn-app-security',
    branch: 'CS',
    subject: 'Computer Networks',
    title: 'The application layer and network security, made simple',
    file: '/book-content/cs/networks/app-security.html',
    chapters: { 'Application Layer': '', 'Network Security': 'crypto' },
    summary: 'Client–server and peer-to-peer programs and the transport each protocol uses, stateful and stateless protocols, DNS names, zones, servers and resource records, iterative and recursive lookups with their query–response pairs counted, HTTP requests, responses and status codes, persistent, non-persistent and pipelined connections, the round trips and the time a web page takes, cookies, web caches and conditional GET, FTP’s control and data connections and TFTP, sending mail with SMTP, MIME and base64, reading it with POP3, IMAP and webmail, secret keys, public keys and RSA worked by hand, message digests, digital signatures and the birthday attack, and firewalls and what an eavesdropper can see, with 18 of the 30 past GATE questions on the two chapters worked in full and short answers for the other 12, in plain words with diagrams.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-os-processes',
    branch: 'CS',
    subject: 'Operating Systems',
    title: 'Processes, threads and CPU scheduling, made simple',
    file: '/book-content/cs/os/processes.html',
    chapters: { 'Process Management I (processes, threads, scheduling)': '' },
    summary: 'Programs and processes, the address space and the PCB, the five process states and the queues between them, user mode, kernel mode, system calls and interrupts, context switches and what they cost, fork, exec, wait and exit, counting the processes and prints of fork programs, threads and what they share, user-level and kernel-level threads and the thread models, turnaround, waiting and response times, and the schedulers FCFS, SJF, HRRN, SRTF, round robin, priority, multilevel feedback queues and rate monotonic, each worked on the same four processes, with all 52 past GATE questions on the chapter worked in full, in plain words with diagrams.',
    stats: ['14 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-os-synchronization',
    branch: 'CS',
    subject: 'Operating Systems',
    title: 'Synchronization, locks and semaphores, made simple',
    file: '/book-content/cs/os/synchronization.html',
    chapters: { 'Process Management II (synchronization)': '' },
    summary: 'Race conditions and lost updates, finding every result a race can give, the critical-section problem and its three requirements, the early attempts and why they fail, Peterson’s solution and the changes that break it, the bakery algorithm, interrupts and atomic instructions, spinlocks, the bounded-waiting hand-over and the ticket lock, semaphores and how to count with them, semaphores around shared variables, ordering with semaphores, precedence graphs, rings, rendezvous and barriers, deadlock, starvation and priority inversion, the producer–consumer, readers–writers and dining-philosophers problems, and monitors with condition variables, with 24 of the 26 past GATE questions on the chapter worked in full and the other 2 answered, in plain words with diagrams.',
    stats: ['14 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-os-deadlocks',
    branch: 'CS',
    subject: 'Operating Systems',
    title: 'Deadlocks, safe states and the banker’s algorithm, made simple',
    file: '/book-content/cs/os/deadlocks.html',
    chapters: { 'Deadlocks': '' },
    summary: 'What a deadlock is, the four conditions that must all hold, resource-allocation graphs and when a cycle means a deadlock, reducing a graph, wait-for graphs, the four ways to deal with deadlocks, prevention by breaking each condition and ordering the resources, safe and unsafe states, the banker’s safety and request algorithms, how many units of one resource are enough, detecting a deadlock with several instances and over a time line, recovery by aborting or preempting, and livelock and starvation, with all 19 past GATE questions on the chapter worked in full, in plain words with diagrams.',
    stats: ['11 chapters', 'Trick sheet', '30 solved questions']
  },
  {
    id: 'cs-os-memory',
    branch: 'CS',
    subject: 'Operating Systems',
    title: 'Memory management, paging and virtual memory, made simple',
    file: '/book-content/cs/os/memory.html',
    chapters: { 'Memory Management': '' },
    summary: 'Logical and physical addresses, the MMU, base and limit, swapping, contiguous allocation with first, next, best and worst fit, internal and external fragmentation, paging and address translation, page table sizes, the TLB and effective access time, multi-level, hashed and inverted page tables, segmentation, the TLB and the cache, page colours, demand paging and page faults, FIFO, optimal, LRU and other replacement policies, Belady’s anomaly and stack algorithms, the clock, thrashing and the working set, with all 46 past GATE questions on the chapter worked in full, in plain words with diagrams.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-os-files',
    branch: 'CS',
    subject: 'Operating Systems',
    title: 'File systems, disk scheduling and I/O, made simple',
    file: '/book-content/cs/os/files.html',
    chapters: { 'File Systems & Device Management': '' },
    summary: 'Files and their attributes, open-file tables, access methods, directories, paths, hard and symbolic links, Unix permissions and access control, consistency semantics and locks, the layout of a file system, contiguous, linked, FAT and indexed allocation, the Unix inode and the largest file, free-space bitmaps, lists, grouping and counting, the buffer cache, journaling and recovery, disk geometry and access time, RAID, the six disk scheduling algorithms on one running example, and how the operating system handles I/O: polling, interrupts, DMA, blocking and non-blocking calls, buffering and spooling. 15 of the 30 past GATE questions on the chapter are worked in full; the other 15, about the disk’s timing and I/O, get short answers that name the chapter of the Disks and I/O book or the processes book that works each one.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-compiler-lexical',
    branch: 'CS',
    subject: 'Compiler Design',
    title: 'Compiler phases and lexical analysis, made simple',
    file: '/book-content/cs/compiler/lexical.html',
    chapters: { 'Lexical Analysis': '' },
    summary: 'What a compiler does and the toolchain around it, the seven phases followed with one statement from characters to target code, front end, back end and intermediate code, compile time and run time, tokens, lexemes and patterns, how to count tokens, regular expressions and regular definitions, transition diagrams, Thompson’s construction, the subset construction, minimizing a DFA, the longest-match rule and lookahead, input buffering with sentinels, Lex, lexical, syntax and semantic errors and recovery, the symbol table and scopes, and type checking. All 21 past GATE questions on the chapter are worked in full.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-compiler-parsing',
    branch: 'CS',
    subject: 'Compiler Design',
    title: 'Grammars and parsing, made simple',
    file: '/book-content/cs/compiler/parsing.html',
    chapters: { 'Parsing Techniques': '' },
    summary: 'What a parser does and the kinds of parsers, context-free grammars, derivations and parse trees, ambiguity and the dangling else, precedence and associativity in trees, grammars and operator tables, left recursion and left factoring, recursive descent with and without backtracking, FIRST and FOLLOW, LL(1) tables and the LL(1) parser, handles, viable prefixes and shift-reduce parsing, operator precedence relations, LR(0) items and the LR(0) automaton, SLR(1), canonical LR(1) and LALR(1) tables, and how the classes of grammars and languages fit together. 49 of the 50 past GATE questions on the chapter are worked in full; the other one is answered here and worked in “Compiler phases and lexical analysis, made simple”.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-compiler-translation',
    branch: 'CS',
    subject: 'Compiler Design',
    title: 'Syntax-directed translation and intermediate code, made simple',
    file: '/book-content/cs/compiler/translation.html',
    chapters: { 'Syntax Directed Translation': '' },
    summary: 'Attributes and semantic rules, annotated parse trees, synthesized and inherited attributes, how a grammar fixes the value of an expression, dependency graphs and the order of evaluation, S-attributed and L-attributed definitions, evaluation during top-down and bottom-up parsing with value stacks and markers, translation schemes and where an action runs, type checking, why compilers use intermediate code and its forms, syntax trees and DAGs, three-address code with quadruples, triples and indirect triples, array addresses in row-major and column-major order, SSA form and φ functions, jumping code and backpatching, and basic blocks and flow graphs. All 27 past GATE questions on the chapter are worked in full; six of them are also worked in “Compiler phases and lexical analysis, made simple” or “Grammars and parsing, made simple”.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-compiler-optimization',
    branch: 'CS',
    subject: 'Compiler Design',
    title: 'Code optimization and run-time environments, made simple',
    file: '/book-content/cs/compiler/optimization.html',
    chapters: { 'Code Optimization & Runtime Environment': '' },
    summary: 'Where the optimizer and code generator sit, leaders and basic blocks, flow graphs, dominators and loops, the DAG of a block, common subexpressions, copy propagation, dead code, constant folding, strength reduction, code motion, induction variables and peephole optimization, data-flow analysis with reaching definitions, live variables and available expressions, register allocation by graph colouring, Sethi–Ullman labels, run-time storage and activation records, static, stack and heap allocation, activation trees, access links and displays, static and dynamic scope with C’s storage classes, and call by value, reference, value-result and name. All 44 past GATE questions on the chapter are worked in full; twenty-two of them are also worked in “Compiler phases and lexical analysis, made simple”, “Grammars and parsing, made simple”, “Syntax-directed translation and intermediate code, made simple” or “Programming in C, made simple”.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-db-er',
    branch: 'CS',
    subject: 'Databases',
    title: 'ER diagrams and the relational model, made simple',
    file: '/book-content/cs/databases/er-model.html',
    chapters: { 'ER Diagrams': '' },
    summary: 'Why a DBMS, schemas and instances, the three levels and data independence, entities and every kind of attribute, relationship sets with their degree and roles, cardinality and participation with the counting they allow, weak entity sets and identifying relationships, turning a description into a diagram, specialization and aggregation, relations, tuples and domains, superkeys, candidate and primary keys with their counting, entity and referential integrity, foreign keys and the actions ON DELETE CASCADE and SET NULL, constraints in SQL, and turning a diagram into the fewest tables. All 16 past GATE questions on the chapter are worked in full.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-db-normalization',
    branch: 'CS',
    subject: 'Databases',
    title: 'Functional dependencies and normalization, made simple',
    file: '/book-content/cs/databases/normalization.html',
    chapters: { 'Functional Dependencies & Normalization': '' },
    summary: 'Redundancy and the update, insertion and deletion anomalies, functional dependencies and how to test them on rows, trivial FDs and counting FDs, Armstrong’s axioms and the derived rules, attribute closure, finding every candidate key with the core and the swap trick, counting superkeys, equivalent sets and minimal covers, 1NF and 2NF with full and partial dependencies, 3NF and BCNF, finding the highest normal form of a schema, lossless-join decomposition with the two-piece test and the chase, dependency preservation, the BCNF method and 3NF synthesis, and multivalued dependencies with 4NF and 5NF. All 34 past GATE questions on the chapter are worked in full.',
    stats: ['14 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-db-ra',
    branch: 'CS',
    subject: 'Databases',
    title: 'Relational algebra and relational calculus, made simple',
    file: '/book-content/cs/databases/relational-algebra.html',
    chapters: { 'Relational Algebra & Relational Calculus': '' },
    summary: 'Relations and the two kinds of query language, selection and projection with estimates of result sizes, union, intersection and difference, Cartesian product and rename for “at least k” and largest-value questions, theta, equi and natural joins and counting their rows, outer joins and NULL, division and “for all” questions, equivalent expressions and query trees, tuple relational calculus, quantifiers and negation, safe expressions and Codd’s theorem, and domain relational calculus side by side with SQL. All 25 past GATE questions on the chapter are worked in full.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-db-sql',
    branch: 'CS',
    subject: 'Databases',
    title: 'SQL, made simple',
    file: '/book-content/cs/databases/sql.html',
    chapters: { 'SQL': '' },
    summary: 'The parts of SQL and the shape of a query, SELECT with DISTINCT and ORDER BY, conditions in WHERE with NULL and three-valued logic, joins written in FROM, with ON and NATURAL JOIN, and counting their rows, outer joins and the ON or WHERE choice, aggregate functions with GROUP BY, HAVING and the order in which the clauses are worked out, subqueries with IN and NOT IN, ANY and ALL with the empty list, correlated subqueries and EXISTS, “none” and “for all” queries, set operations with and without ALL, derived tables, WITH and views, creating tables with keys and constraints, and the cost of a nested-loop join. Every query of the chapters is run on a real database. All 33 past GATE questions on the chapter are worked in full.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-db-transactions',
    branch: 'CS',
    subject: 'Databases',
    title: 'Transactions and concurrency control, made simple',
    file: '/book-content/cs/databases/transactions.html',
    chapters: { 'Transactions & Concurrency Control': '' },
    summary: 'The ACID properties and the states of a transaction, schedules and how many there are, the lost update, the dirty read and the other problems of a careless order, conflicting operations and conflict equivalence, the precedence graph and the test for conflict serializability, serial orders and counting the conflict serializable schedules, view serializability and blind writes, recoverable, cascadeless and strict schedules, shared and exclusive locks with two-phase locking and its kinds, deadlocks with the wait-for graph, wait-die and wound-wait, timestamp ordering with Thomas’s write rule, and recovery with a log, write-ahead logging, undo and redo, and checkpoints. Every schedule of the chapters is checked by a program. All 30 past GATE questions on the chapter are worked in full.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-db-indexing',
    branch: 'CS',
    subject: 'Databases',
    title: 'File structures and indexing, made simple',
    file: '/book-content/cs/databases/indexing.html',
    chapters: { 'File Structures & Indexing': '' },
    summary: 'Records and blocks, the blocking factor and spanned records, heap, sorted and hashed files and the cost of each in block accesses, dense and sparse indexes, primary, clustering and secondary indexes, clustered and unclustered indexes, the size of an index and the cost of a search, multi-level indexes, hash indexes and dynamic hashing, B-trees with insertion and splits, B+ trees and how full their nodes must be, the order of a node from the block size, the height of a tree, disk accesses and range queries along the leaf chain, and insertion into a B+ tree with leaf and inner splits. Every count in the chapters is checked by a program. All 24 past GATE questions on the chapter are worked in full.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-toc-regular',
    branch: 'CS',
    subject: 'Theory of Computation',
    title: 'Regular languages and finite automata, made simple',
    file: '/book-content/cs/toc/regular.html',
    chapters: { 'RL, FA, RE & RG': '' },
    summary: 'Strings, languages and the operations on them, DFAs and how to read one, the dead state, designing DFAs for prefixes, patterns, counts and binary remainders, the product construction and the complement, counting the states a language needs, NFAs, ε-moves and the ε-closure, the subset construction and how big the DFA can be, minimizing a DFA and machines with outputs, regular expressions and their laws, counting strings, from automata to expressions and back by removing states and by Arden’s rule, regular grammars, closure properties and the powers of a language, and the pumping lemma, with the tricks that make each question quick. The 54 past GATE questions on the chapter that need nothing beyond regular languages are worked in full.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-toc-cfl',
    branch: 'CS',
    subject: 'Theory of Computation',
    title: 'Context-free languages and pushdown automata, made simple',
    file: '/book-content/cs/toc/context-free.html',
    chapters: { 'CFL & PDA': '' },
    summary: 'Context-free grammars and derivations, reading a grammar’s language and testing the options with short strings, designing grammars from the outside in, leftmost and rightmost derivations and counting parse trees, ambiguity, the dangling else and inherent ambiguity, counting with a grammar by scoring its productions, useless variables, ε-productions and unit productions, Chomsky and Greibach normal forms and the CYK table, pushdown automata, their runs and the two kinds of acceptance, designing PDAs, deterministic PDAs and what guessing adds, telling whether a language is context-free and the pumping lemma, closure properties, and mixed questions on regular languages, with the tricks that make each question quick. The 47 past GATE questions on the chapter whose hardest part is context-free languages are worked in full.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-toc-tm',
    branch: 'CS',
    subject: 'Theory of Computation',
    title: 'Turing machines and the classes of languages, made simple',
    file: '/book-content/cs/toc/turing.html',
    chapters: { 'CSL, RS, RES, LBA & TM': '' },
    summary: 'Turing machines, their moves and configurations, designing machines with marks and passes and counting their moves, computing functions, the variants of the Turing machine and why none adds power, two stacks and the universal machine, recursive and recursively enumerable languages, deciders, recognizers and dovetailing, a language and its complement, linear bounded automata, context-sensitive grammars and the Chomsky hierarchy, closure properties of all six classes, countable and uncountable sets and the diagonal argument, telling quickly whether a language is regular, telling whether it is context-free, and a method for placing any language in its class, with the tricks that make each question quick. The 34 past GATE questions on the chapter whose hardest part is Turing machines and the classes of languages are worked in full.',
    stats: ['10 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-toc-undec',
    branch: 'CS',
    subject: 'Theory of Computation',
    title: 'Undecidability and reductions, made simple',
    file: '/book-content/cs/toc/undecidability.html',
    chapters: { 'Undecidability': '' },
    summary: 'Decision problems as languages, deciders and recognizers, problems with a fixed answer, the halting problem and why no machine decides it, mapping reductions and which properties travel along them, Rice’s theorem used in two steps and which properties of a language are RE, questions about a limited number of steps, what can be decided about regular languages, about context-free languages and about deterministic PDAs, accepting histories, Post’s correspondence problem and the questions about grammars that it settles, the decidability table for all six classes with a method for any question about it, and P, NP, NP-complete and NP-hard, with a reduction from 3-SAT to independent set worked in full and the tricks that make each question quick. The 23 past GATE questions on undecidability are worked in full.',
    stats: ['10 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-dm-logic',
    branch: 'CS',
    subject: 'Discrete Mathematics',
    title: 'Mathematical logic, made simple',
    file: '/book-content/cs/dm/logic.html',
    chapters: { 'Mathematical Logic': '' },
    summary: 'Propositions, the connectives and their truth tables, the order of the connectives and which of them are commutative and associative, the many English ways of saying “if”, “only if” and “unless”, the converse, inverse and contrapositive, tautologies, contradictions and contingencies and the quick hunt for a false row, the laws of logic and how to compare formulas, CNF and DNF read off a truth table, complete sets of connectives, valid arguments, the rules of inference and the two famous mistakes, truth-tellers and liars, predicates and the quantifiers “for all” and “there exists”, translating English sentences with one quantifier and with two, “exactly one” and “everyone else”, the order of quantifiers drawn as a grid, the laws that move quantifiers, and models, domains and induction, with the tricks that make each question quick. The 41 past GATE questions on mathematical logic are worked in full.',
    stats: ['12 chapters', 'Trick sheet', '40 solved questions']
  },
  {
    id: 'cs-dm-sets',
    branch: 'CS',
    subject: 'Discrete Mathematics',
    title: 'Sets, relations, functions and groups, made simple',
    file: '/book-content/cs/dm/sets.html',
    chapters: { 'Set Theory & Algebra': '' },
    summary: 'Sets, subsets and power sets and how to count choices element by element, the laws of union, intersection and complement read off Venn regions, relations and the tests for reflexive, symmetric, antisymmetric and transitive, how many relations of each kind there are, equivalence relations, partitions and the Bell numbers, closures, functions that are one-to-one, onto or both, composition, inverses and images, counting functions and onto functions, countable and uncountable sets and the diagonal argument, partial orders and Hasse diagrams, special elements and total orders, lattices, distributive and complemented ones, semigroups, monoids and groups, cyclic groups and Lagrange’s theorem, and divisors, remainders and fast powers mod n, with the tricks that make each question quick. Of the 58 past GATE questions on set theory and algebra, 57 are worked in full, and the last, worked in full in “Mathematical logic, made simple”, is answered briefly.',
    stats: ['13 chapters', 'Trick sheet', '40 solved questions']
  }
]
