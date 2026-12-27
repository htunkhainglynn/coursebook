// Each lecture has three [prompt, answer] pairs. Keep their order stable for saved reviews.
export const questions={
  'missing:lecture-1':[
    ["What does a shell do with a command line?","It parses the words and runs a command with arguments."],
    ["What connects two programs in a pipeline?","The standard output of one becomes the standard input of the next."],
    ["What does a relative path start from?","The current working directory."]
  ],
  'missing:lecture-2':[
    ["Why send diagnostics to standard error?","A pipeline can still process the regular output as data."],
    ["What does exporting a variable do?","It lets child processes inherit its value."],
    ["Why can a tmux session survive a disconnect?","A separate server keeps the session running."]
  ],
  'missing:lecture-3':[
    ["What does a Vim motion specify?","A movement or the span for an editing operation."],
    ["What does a language server add to a text editor?","Language-aware help such as definitions and diagnostics."],
    ["How does inline completion differ from an agent?","One suggests text at the cursor. An agent can plan and carry out several steps."]
  ],
  'missing:lecture-4':[
    ["Why set a breakpoint?","To inspect state at a specific point in execution."],
    ["How is a profiler different from a debugger?","It measures where resources go across a run."],
    ["Why profile again after a change?","The bottleneck may have moved or the change may have had little effect."]
  ],
  'missing:lecture-5':[
    ["What does a commit describe?","A project snapshot with metadata and links to its parents."],
    ["What is a branch in Git?","A movable reference to a commit."],
    ["When can a merge fast-forward?","The current tip is an ancestor of the incoming tip."]
  ],
  'missing:lecture-6':[
    ["Why pin dependency versions?","To make installs more reproducible."],
    ["What does a virtual environment isolate?","The Python packages available to a project."],
    ["What distinguishes an image from a container?","The image supplies the template. A container is an instance of it."]
  ],
  'missing:lecture-7':[
    ["What context helps an agent make a focused change?","A concrete goal, relevant files and acceptance criteria."],
    ["Why limit the tools available to an agent?","To keep its actions within the scope of the task."],
    ["How can you check a claimed fix?","Reproduce the issue, inspect the changes and run a regression test."]
  ],
  'missing:lecture-8':[
    ["What belongs in a minimal reproducer?","Only the inputs and steps needed to trigger the problem."],
    ["Why include expected and actual results in a bug report?","They make the discrepancy testable."],
    ["What makes a review comment actionable?","Identify a specific problem, its impact and a way to address it."]
  ],
  'missing:lecture-9':[
    ["What does a formatter automate?","Consistent presentation of source code."],
    ["What can line coverage miss?","Untested branches and incorrect results on executed lines."],
    ["Why run checks in continuous integration?","To apply the same checks in a shared environment for each change."]
  ],
  '15213:lecture-1':[
    ["Why can identical bits represent different values?","The type and encoding determine their meaning."],
    ["What does a compiler do?","It translates source into a lower-level representation."],
    ["Why can memory access dominate running time?","A data fetch can take far longer than an arithmetic instruction."]
  ],
  '15213:lecture-2':[
    ["How many patterns fit in eight bits?","256 distinct patterns."],
    ["Where does little-endian order put the least significant byte?","At the lowest address."],
    ["How do you isolate selected bits?","Use bitwise AND with a mask containing ones in those positions."]
  ],
  '15213:lecture-3':[
    ["What is the range of an 8-bit two’s complement integer?","−128 through 127."],
    ["What does sign extension copy?","The old sign bit fills the new high positions."],
    ["What follows the largest unsigned C value when incremented in its type?","Zero, because unsigned arithmetic wraps modulo a power of two."]
  ],
  '15213:lecture-4':[
    ["What does the exponent control?","The scale of the represented value."],
    ["Why can 0.1 require rounding in binary?","Its exact binary fraction repeats forever."],
    ["Why can grouping floating-point additions change the result?","Each intermediate sum can be rounded."]
  ],
  '15213:lecture-5':[
    ["What role does a register play?","It holds a small value directly in the processor."],
    ["How does a load differ from a store?","A load reads memory into a register. A store writes memory."],
    ["What does x86 LEA compute?","An effective address expression without reading the addressed data."]
  ],
  '15213:lecture-6':[
    ["What do condition codes describe?","Properties such as zero or a carry from an operation."],
    ["How can a branch implement a loop?","A jump sends control back to a previous instruction."],
    ["When is a jump table useful?","When cases occupy a reasonably dense range of integers."]
  ],
  '15213:lecture-7':[
    ["What does an x86 call save before transferring control?","The address of the following instruction."],
    ["What is a stack frame for?","It holds per-call state like saved registers and local storage."],
    ["Who restores a callee-saved register if it is changed?","The called procedure."]
  ],
  '15213:lecture-8':[
    ["How far apart are adjacent elements of a C array?","The size of one element in bytes."],
    ["How are C multidimensional arrays laid out?","In row-major order, with the last index varying fastest."],
    ["Why can a struct exceed the sum of field sizes?","Alignment may add padding between fields and at the end."]
  ],
  '15213:lecture-9':[
    ["Why might a compiler keep a local variable entirely in a register?","Its address need not escape and register access is cheap."],
    ["How does a union store its members?","They share the same underlying storage."],
    ["What does a debugger’s backtrace show?","The active chain of procedure calls."]
  ],
  '15213:lecture-10':[
    ["What is loop-invariant code motion?","Computing an unchanged expression outside the loop."],
    ["Why can aliasing inhibit optimization?","A write through one pointer might change a value read through another."],
    ["How do independent accumulators help?","They shorten dependency chains and expose parallel work."]
  ],
  '15213:lecture-11':[
    ["What is temporal locality?","Recently used data tends to be used again soon."],
    ["What is spatial locality?","Data near a recent access tends to be used soon."],
    ["Why use a hierarchy of memories?","Small fast levels serve frequent accesses while larger levels provide capacity."]
  ],
  '15213:lecture-12':[
    ["What is a cache line?","A block of data transferred and stored as a unit."],
    ["What does a cache tag identify?","Which memory block occupies a candidate line."],
    ["What causes a conflict miss?","Competing blocks map to the same set and evict one another."]
  ],
  '15213:lecture-13':[
    ["What does symbol resolution connect?","References to names with their definitions."],
    ["What is relocation?","Adjusting references to match where code and data are placed."],
    ["How can a shared library save memory?","Multiple processes can map the same read-only code pages."]
  ],
  '15213:lecture-14':[
    ["What is an interrupt?","An asynchronous event that transfers control to a handler."],
    ["What does a context switch preserve?","The execution state needed to resume a task."],
    ["How do parent and child distinguish a successful fork?","The child receives zero and the parent receives the child’s process ID."]
  ],
  '15213:lecture-15':[
    ["What is a signal?","A notification of an event delivered to a process or thread."],
    ["What happens to a blocked signal?","It can stay pending until it is unblocked."],
    ["What does a nonlocal jump restore?","A saved execution context from an earlier point in an active call."]
  ],
  '15213:lecture-16':[
    ["What is a file descriptor?","A process-local integer identifying an open I/O resource."],
    ["What does a short read mean?","Fewer bytes arrived than requested, which can be normal."],
    ["Why buffer small writes?","Batching can reduce the number of system calls."]
  ],
  '15213:lecture-17':[
    ["What does a page table map?","Virtual pages to physical frames or other page states."],
    ["Which address bits survive page translation unchanged?","The offset within a page."],
    ["What may happen on a page fault?","The OS may supply a missing page or reject an invalid access."]
  ],
  '15213:lecture-18':[
    ["Why can two processes use the same virtual address safely?","Each has its own address mappings."],
    ["When does copy-on-write copy a shared page?","When a write requires a private copy."],
    ["What does a file-backed mapping connect?","A virtual address range to data in a file."]
  ],
  '15213:lecture-19':[
    ["What is internal fragmentation?","Space inside an allocated block that the request did not need."],
    ["What is external fragmentation?","Free space split into pieces too small for a request."],
    ["Why split a free block?","To satisfy a small request while leaving a reusable remainder."]
  ],
  '15213:lecture-20':[
    ["What does coalescing do?","Merges neighboring free blocks."],
    ["Why separate free lists by size?","To narrow the search for a suitable block."],
    ["How can boundary tags help an allocator?","They let it locate adjacent blocks for merging."]
  ],
  '15213:lecture-21':[
    ["What does a socket provide to an application?","An endpoint for communication."],
    ["What role does a port play?","It helps direct traffic to the right endpoint on a host."],
    ["Why agree on network byte order?","Machines can interpret multi-byte fields consistently."]
  ],
  '15213:lecture-22':[
    ["What does a listening socket do?","It waits for incoming connection requests."],
    ["What does accept return on success?","A new descriptor for one connected client."],
    ["Why must an application define message boundaries on TCP?","TCP supplies a byte stream without record boundaries."]
  ],
  '15213:lecture-23':[
    ["What is concurrency?","Multiple activities can make progress over overlapping periods."],
    ["How can one thread manage several connections?","Wait for readiness events and service the ready descriptors."],
    ["What do threads in one process share?","An address space and resources such as open files."]
  ],
  '15213:lecture-24':[
    ["Why can a shared increment lose an update?","Two threads can read the same old value before writing."],
    ["What is a critical section?","Code accessing shared state that needs coordinated entry."],
    ["What does a mutex guarantee to cooperating threads?","At most one holds that mutex at a time."]
  ],
  '15213:lecture-25':[
    ["How can consistent lock order help?","It prevents circular waiting among those locks."],
    ["Why wait for a condition in a loop?","The condition may no longer hold after waking."],
    ["What does a producer wait for in a full bounded queue?","Space for another item."]
  ],
  '15213:lecture-26':[
    ["How is speedup measured?","Baseline time divided by parallel execution time."],
    ["Why does a serial section limit speedup?","More workers cannot shorten that section."],
    ["What is false sharing?","Independent writes to one cache line cause unnecessary coherence traffic."]
  ],
  '15213:lecture-27':[
    ["Why can clock speed be hard to increase?","Faster switching can exceed power and cooling limits."],
    ["Why does adding cores require software changes?","The work must expose independent tasks to use them."],
    ["What makes specialized hardware attractive?","It can perform a particular workload with less energy or time."]
  ],
  'cs162:lecture-1':[
    ["What does an operating system abstract?","Hardware resources such as processors, memory and disks."],
    ["Why separate kernel and user mode?","To restrict privileged operations to trusted code."],
    ["How does a program request a kernel service?","Through a system call."]
  ],
  'cs162:lecture-2':[
    ["What does a thread represent?","A sequence of execution with its own registers and stack."],
    ["What is an address space?","The memory addresses and mappings visible to a process."],
    ["What is a dual-mode processor for?","Enforcing different privileges for user and kernel execution."]
  ],
  'cs162:lecture-3':[
    ["What does a process add to a thread?","A resource and protection context for one or more threads."],
    ["Why does each thread need its own stack?","Calls and local variables differ between threads."],
    ["What happens when a thread blocks?","It stops being runnable until the awaited event occurs."]
  ],
  'cs162:lecture-4':[
    ["What does opening a file produce on Unix?","A file descriptor."],
    ["How can two descriptors share a file offset?","They can refer to the same open file description."],
    ["What does a successful positive-length read returning zero indicate for a regular file?","The current offset has reached the end."]
  ],
  'cs162:lecture-5':[
    ["What does IPC stand for?","Interprocess communication."],
    ["Which way does data move in a basic Unix pipe?","From the write end to the read end."],
    ["When can a pipe reader see end of file?","After every write end closes and buffered data is drained."]
  ],
  'cs162:lecture-6':[
    ["What makes concurrent behavior nondeterministic?","Different schedules can interleave operations differently."],
    ["What property makes an operation atomic?","Other participants observe it as one indivisible step."],
    ["Why must all writers use the same lock?","Different locks cannot exclude each other."]
  ],
  'cs162:lecture-6.5':[
    ["Can a race occur on one core?","Yes, preemption can interleave partial operations."],
    ["What does a shared invariant describe?","A property that must hold whenever others can observe the state."],
    ["Why keep a critical section short?","It reduces time other threads wait for access."]
  ],
  'cs162:lecture-7':[
    ["What does a counting semaphore represent?","A count of available permits."],
    ["What does an atomic test-and-set return?","The previous value while setting the new one indivisibly."],
    ["When might spinning be reasonable?","When the expected wait is short and the holder can run."]
  ],
  'cs162:lecture-8':[
    ["What is a monitor?","Shared state and operations guarded by mutual exclusion."],
    ["What happens to the lock during a condition wait?","It is atomically released for waiting and reacquired before return."],
    ["When may two readers hold a readers-writer lock?","When there is no active writer and the policy permits them."]
  ],
  'cs162:lecture-9':[
    ["Why can readers starve a writer?","New readers can keep arriving before the reader count reaches zero."],
    ["What does signaling a condition tell a waiter?","The relevant state may have changed."],
    ["How does exec change a process?","It replaces its program image while preserving its process ID."]
  ],
  'cs162:lecture-10':[
    ["How is turnaround time measured?","Completion time minus arrival time."],
    ["What causes a scheduling convoy?","A long task makes many short tasks wait behind it."],
    ["What does the round-robin time quantum control?","How long a runnable task runs before rotation."]
  ],
  'cs162:lecture-11':[
    ["What does a feedback scheduler learn from past CPU use?","Whether a task tends to block quickly or use full time slices."],
    ["How does aging improve forward progress?","Waiting tasks gradually gain priority."],
    ["Which task does earliest-deadline-first prefer?","The ready task with the closest absolute deadline."]
  ],
  'cs162:lecture-12':[
    ["What is deadlock?","Tasks wait indefinitely for resources held by one another."],
    ["What does hold and wait mean?","Keeping one resource while requesting another."],
    ["How can a global order on resource acquisition help?","It rules out cycles in the acquisition order."]
  ],
  'cs162:lecture-13':[
    ["How does a base register translate an address?","It adds a relocation offset to a valid logical address."],
    ["What does a bounds check enforce?","The address must lie within the allowed range."],
    ["Why divide memory into pages?","Nonadjacent frames can hold adjacent virtual pages."]
  ],
  'cs162:lecture-14':[
    ["What does a TLB cache?","Recently used address translations."],
    ["Does a TLB miss imply a page fault?","No, a valid translation may already exist in the page table."],
    ["Why use several page-table levels?","Unused parts of a sparse address space need no lower-level tables."]
  ],
  'cs162:lecture-15':[
    ["What is demand paging?","Loading or creating a page when it is first needed."],
    ["What does a dirty bit record?","Whether a page was modified after it became clean."],
    ["When can a faulting instruction resume?","After the operating system establishes the required valid mapping."]
  ],
  'cs162:lecture-16':[
    ["What information would optimal replacement need?","When each resident page will be used next."],
    ["What does LRU try to evict?","The page unused for the longest time."],
    ["How does clock approximate recency?","It clears reference bits and gives recently touched pages another chance."]
  ],
  'cs162:lecture-17':[
    ["What is thrashing?","Spending most time moving pages instead of executing useful work."],
    ["What is a working set?","The pages a task actively uses in a time window."],
    ["What does DMA let a device do?","Transfer data to or from memory without the CPU copying each word."]
  ],
  'cs162:lecture-18':[
    ["What contributes to a hard disk read delay?","Queueing, seeking, rotational delay and data transfer."],
    ["Why are sequential disk reads efficient?","They amortize positioning over many bytes."],
    ["What does IOPS measure?","Completed input or output operations per second."]
  ],
  'cs162:lecture-19':[
    ["How does Little’s law relate queue size and time?","Mean items in a stable system equal throughput times mean time in the system."],
    ["Why does delay rise near full utilization?","Bursts leave little spare capacity to clear the queue."],
    ["What does a directory map?","Names to file identifiers or metadata references."]
  ],
  'cs162:lecture-20':[
    ["What does an inode store?","File metadata and information locating the file data."],
    ["How does an indirect block expand a file?","It contains pointers to more blocks."],
    ["Why place related files close together?","To reduce the cost of moving between their blocks."]
  ],
  'cs162:lecture-21':[
    ["What does write-back caching defer?","Writing modified data to storage."],
    ["Why can a crash leave metadata inconsistent?","Related updates may reach storage at different times."],
    ["What does a journal record?","Changes that support recovery after interruption."]
  ],
  'cs162:lecture-22':[
    ["What is transaction atomicity?","Either all changes take effect or none do."],
    ["Why check correctness at the endpoints?","Intermediate components cannot guarantee the whole application outcome."],
    ["What are the two broad stages of two-phase commit?","Participants prepare, then the coordinator communicates the decision."]
  ],
  'cs162:lecture-23':[
    ["Why can a prepared participant have to wait?","It may not know whether the coordinator decided to commit."],
    ["What does IP try to deliver?","Individual datagrams on a best-effort basis."],
    ["What service does TCP add for applications?","Reliable ordered delivery of a byte stream."]
  ],
  'cs162:lecture-24':[
    ["What is remote procedure call?","A local-looking call implemented by messages to another process."],
    ["Why is a timeout ambiguous?","The request, the execution or just the reply may have failed."],
    ["Why cache remote file data?","To avoid repeated network round trips."]
  ],
  'cs162:lecture-25':[
    ["What is a cache callback in AFS?","A promise to notify a client when its cached data becomes stale."],
    ["What is the basic interface of a key-value store?","Read and write values by key."],
    ["How does replication differ from partitioning?","Replication duplicates data. Partitioning divides it among nodes."]
  ],
  'cs162:lecture-26':[
    ["How does Chord arrange identifiers?","On a logical ring shared by nodes and keys."],
    ["Which node normally owns a Chord key?","Its first live successor on the ring, including an exact match."],
    ["Why keep fingers in Chord?","Long-range pointers reduce lookup hops."]
  ],
  '15445:lecture-1':[
    ["What is a candidate key?","A minimal set of attributes uniquely identifying each tuple."],
    ["What does selection change?","It keeps rows satisfying a predicate."],
    ["What does projection choose?","The attributes to keep in the result."]
  ],
  '15445:lecture-2':[
    ["What is the difference between WHERE and HAVING?","WHERE filters rows before grouping. HAVING filters groups."],
    ["What does a window function preserve?","Individual rows while computing over related rows."],
    ["What does COUNT(column) skip?","Rows where that column is NULL."]
  ],
  '15445:lecture-3':[
    ["What is a database page?","A fixed-size unit used to organize and transfer stored data."],
    ["Why use a slot directory?","A tuple can move within the page while keeping the same slot."],
    ["What does a record identifier commonly contain?","A page identifier and a slot number."]
  ],
  '15445:lecture-4':[
    ["What does the buffer pool keep in memory?","Copies of database pages."],
    ["Why pin a page?","To prevent eviction while a caller uses it."],
    ["What makes a frame dirty?","It contains changes that have not reached storage."]
  ],
  '15445:lecture-5':[
    ["Why use an append-only storage layout?","To turn scattered changes into sequential writes."],
    ["What does compaction reclaim?","Space occupied by obsolete versions or deleted data."],
    ["What trade-off comes with deferred cleanup?","Fast writes can create extra work for reads and later merging."]
  ],
  '15445:lecture-6':[
    ["Which layout favors reading a few columns across many rows?","Column-oriented storage."],
    ["Why can similar values compress well together?","Repetition or small differences need fewer bits."],
    ["What does dictionary encoding substitute for a repeated value?","A compact code referencing a dictionary entry."]
  ],
  '15445:lecture-7':[
    ["What is a hash table collision?","Different keys are assigned to the same slot or bucket."],
    ["How does linear probing handle an occupied slot?","It checks subsequent slots for a match or free space."],
    ["Why avoid a nearly full probing table?","Long probe sequences increase lookup cost."]
  ],
  '15445:lecture-8':[
    ["Why do B+ trees have high fan-out?","Many child pointers fit on a page, keeping the tree shallow."],
    ["Where are data entries in a B+ tree?","At the leaf level."],
    ["How do linked leaves help?","A range scan can advance in key order."]
  ],
  '15445:lecture-9':[
    ["What does a negative Bloom filter answer mean under normal insert-only use?","The key is absent."],
    ["Why verify a positive filter answer?","A false positive is possible."],
    ["What is a covering index?","An index containing all values needed by a query."]
  ],
  '15445:lecture-10':[
    ["What does an index latch protect?","The in-memory structure during short operations."],
    ["Why acquire a child latch before releasing its parent?","To prevent a structural change invalidating the descent."],
    ["Why can a page split require work in ancestors?","A new separator may need to be inserted above."]
  ],
  '15445:lecture-11':[
    ["Why use an external sort?","The input does not fit in memory."],
    ["What is a sorted run?","A sorted portion ready to merge with other portions."],
    ["What state does a hash aggregate maintain?","An aggregate value or accumulator for each group key."]
  ],
  '15445:lecture-12':[
    ["What does a nested-loop join do for each outer row?","Searches the inner input for matches."],
    ["Which input normally builds an in-memory hash join?","The smaller input, to reduce memory pressure."],
    ["What ordering helps a merge join?","Both inputs sorted on compatible join keys."]
  ],
  '15445:lecture-13':[
    ["What does an iterator’s next operation return?","The next available result or an end indication."],
    ["What is a pipeline breaker?","An operator that must collect input before it can emit results."],
    ["Why push filters toward a scan?","Fewer rows reach later operators."]
  ],
  '15445:lecture-14':[
    ["How does vectorized execution reduce overhead?","It processes a batch per call instead of a single row."],
    ["Why compile a query plan?","To specialize operations and reduce interpretation overhead."],
    ["What can limit parallel query speedup?","Uneven work, coordination costs or memory bandwidth."]
  ],
  '15445:lecture-15':[
    ["What does a query optimizer choose?","A physical execution plan for a logical query."],
    ["What is selectivity?","The fraction of rows that satisfy a predicate."],
    ["Why can join order matter?","Intermediate result sizes can differ greatly."]
  ],
  '15445:lecture-16':[
    ["What do histograms estimate?","Value distributions used to predict result sizes."],
    ["When can an independence assumption fail?","When the filtered attributes are correlated."],
    ["Why retain a more expensive sorted subplan?","Its ordering may save a costly sort later."]
  ],
  '15445:lecture-17':[
    ["What is a serial schedule?","Transactions run to completion one at a time."],
    ["When do two accesses conflict?","Different transactions touch the same item and at least one writes."],
    ["What does an acyclic precedence graph establish?","The schedule is conflict serializable."]
  ],
  '15445:lecture-18':[
    ["What are the two phases of two-phase locking?","Acquire locks in the growing phase and release them in the shrinking phase."],
    ["How long does strict two-phase locking retain write locks?","Until commit or abort."],
    ["What does a cycle in a basic waits-for graph indicate?","A deadlock."]
  ],
  '15445:lecture-19':[
    ["What does a transaction timestamp specify?","A proposed position in the serialization order."],
    ["Why might timestamp ordering abort an operation?","The operation conflicts with the required order."],
    ["What distinction separates a read timestamp from a write timestamp?","They track the latest accepted reader and writer respectively."]
  ],
  '15445:lecture-20':[
    ["Why retain older row versions?","Older snapshots may still need them."],
    ["What determines visibility for a snapshot read?","The version’s creation and replacement relative to the snapshot and commit state."],
    ["When is an old version safe to reclaim?","Once no relevant snapshot or recovery task needs it."]
  ],
  '15445:lecture-21':[
    ["What is write-ahead logging?","Persist the relevant log before writing a changed page to durable storage."],
    ["Why can a steal policy require undo?","Uncommitted data may reach disk."],
    ["Why can a no-force policy require redo?","Committed data may still be only in memory."]
  ],
  '15445:lecture-22':[
    ["What are the three main ARIES restart phases?","Analysis, redo and undo."],
    ["How does a page LSN help recovery?","It shows which logged changes the page already contains."],
    ["Why log compensation records?","To track undo work even if recovery is interrupted."]
  ],
  '15445:lecture-23':[
    ["What is horizontal partitioning?","Splitting rows of a relation among partitions."],
    ["Why choose a partition key carefully?","It affects balance and how much work crosses nodes."],
    ["When is a join local to a partition?","Matching inputs are already colocated there."]
  ],
  '15445:lecture-24':[
    ["Why coordinate a distributed commit?","All participants must agree on one outcome."],
    ["What does a prepare vote of yes promise?","The participant can honor a later commit decision."],
    ["Why can synchronous replication raise write latency?","The writer waits for remote acknowledgments."]
  ],
  '15445:lecture-25':[
    ["What access pattern favors a column store?","Scanning a small subset of attributes across many records."],
    ["Why separate storage and compute?","The system can scale them independently."],
    ["Why benchmark a system with representative queries?","Performance depends on the workload and data distribution."]
  ],
  'cs144:lecture-1':[
    ["What abstraction does TCP give the web client?","A reliable ordered stream of bytes."],
    ["What does a byte stream’s remaining capacity measure?","How many more bytes can be buffered now."],
    ["When is a closed byte stream fully read?","After the writer closes and the reader drains all buffered bytes."]
  ],
  'cs144:lecture-2':[
    ["What does a datagram carry besides its payload?","A header with delivery information."],
    ["What is encapsulation?","Carrying one protocol’s message as the payload of another."],
    ["How can one host support several network applications?","Transport endpoints use port numbers to distinguish traffic."]
  ],
  'cs144:lecture-3':[
    ["How can a receiver detect duplicate data?","Track which sequence ranges have already arrived."],
    ["What prompts retransmission when feedback never arrives?","A timer expires."],
    ["Why buffer out-of-order data?","The receiver can deliver it once the missing gap is filled."]
  ],
  'cs144:lecture-4':[
    ["What do TCP sequence numbers count during data transfer?","Bytes in the stream."],
    ["What does a cumulative ACK identify?","The next sequence number the receiver expects in order."],
    ["What does a receive window advertise?","How much more data the receiver is prepared to accept."]
  ],
  'cs144:lecture-5':[
    ["What does the SYN exchange establish?","Initial sequence numbers for the two directions."],
    ["How much sequence space does a FIN consume?","One position."],
    ["Can one TCP direction finish before the other?","Yes, each direction can close independently."]
  ],
  'cs144:lecture-6':[
    ["What does circuit switching reserve?","Capacity along a path for the connection."],
    ["How does packet switching share a link?","Flows take turns sending packets as needed."],
    ["What happens when packets arrive faster than a link can send?","The queue grows until capacity is reached or packets are dropped."]
  ],
  'cs144:lecture-7':[
    ["What sets the steady throughput limit of one path?","Its bottleneck service rate."],
    ["What is the bandwidth-delay product?","The amount in flight needed to fill a path at a given rate and round-trip time."],
    ["What grows when extra in-flight data only fills a queue?","Delay, with little extra throughput."]
  ],
  'cs144:lecture-8':[
    ["Why can a busy link deliver little useful data?","It may carry redundant traffic or packets that are discarded later."],
    ["What is congestion collapse?","Increasing offered load causes useful throughput to fall sharply."],
    ["Why must competing senders react to congestion?","They share scarce capacity and can otherwise overload the same queue."]
  ],
  'cs144:lecture-9':[
    ["What does goodput count?","Useful data delivered to the application per unit time."],
    ["What is an equal share of a 90 Mbps link among three equally demanding flows?","30 Mbps each, ignoring overhead."],
    ["What does max-min fairness prioritize?","Improving the smallest allocations before larger ones."]
  ],
  'cs144:lecture-10':[
    ["What does the congestion window limit?","How much unacknowledged data the sender permits in flight."],
    ["How does classic slow start grow with regular acknowledgments?","Roughly doubling the window each round trip."],
    ["What does AIMD stand for?","Additive increase and multiplicative decrease."]
  ],
  'cs144:lecture-11':[
    ["What is the difference between routing and forwarding?","Routing determines paths. Forwarding uses the resulting table for each packet."],
    ["Which matching IP prefix usually wins?","The longest matching prefix."],
    ["What is an autonomous system?","A collection of networks under a common routing policy."]
  ],
  'cs144:lecture-12':[
    ["What does a serial link transmit?","Bits one after another over a channel."],
    ["Why use framing on a byte stream?","To identify where individual messages begin and end."],
    ["What does a home gateway connect?","The local network and an upstream network."]
  ],
  'cs144:lecture-13':[
    ["Why keep a NAT mapping table?","To associate translated traffic with internal endpoints."],
    ["How can two devices share one public IPv4 address for outgoing TCP connections?","The gateway can assign distinct external source ports."],
    ["What does DHCP commonly supply?","An address lease and network configuration such as a gateway."]
  ],
  'cs144:lecture-14':[
    ["Why put a buffer between independent clocks?","It absorbs temporary differences in timing."],
    ["What is an underrun?","The reader needs an item before one is available."],
    ["Can a finite buffer absorb a permanent rate mismatch?","No, it will eventually fill or empty without adjustment."]
  ],
  'cs144:lecture-15':[
    ["Why can a mobile terminal session need to survive an address change?","A device may switch between networks."],
    ["What does local echo prediction improve?","Perceived typing responsiveness on a delayed link."],
    ["Why reconcile predictions with remote state?","The remote application determines the actual screen contents."]
  ],
  'cs144:lecture-16':[
    ["Which property keeps a message private?","Confidentiality."],
    ["Which property concerns detecting unexpected changes?","Integrity."],
    ["Why authenticate the other endpoint?","To establish that the peer has the intended identity."]
  ],
  'mit6824:lecture-1':[
    ["What is partial failure?","One component can fail while others continue running."],
    ["Why replicate a service?","To keep it available or preserve data when a replica fails."],
    ["What does a MapReduce shuffle group together?","Intermediate values with the same key."]
  ],
  'mit6824:lecture-2':[
    ["Why can retrying an RPC repeat a change?","The first call may have completed before its reply was lost."],
    ["What makes an operation idempotent?","Repeating it has the same intended effect as performing it once."],
    ["Why protect a server’s shared map?","Concurrent handlers may access it at the same time."]
  ],
  'mit6824:lecture-3':[
    ["Why does GFS use large chunks?","To reduce metadata and coordination for large sequential operations."],
    ["What information does the master provide to a reader?","Chunk identifiers and replica locations."],
    ["Who orders mutations to a leased chunk?","Its primary replica."]
  ],
  'mit6824:lecture-4':[
    ["What is the primary responsible for?","Ordering client operations and coordinating replication."],
    ["Why must a backup catch up before promotion?","It needs the state already promised to clients."],
    ["What is split brain?","Multiple replicas act as the sole primary at the same time."]
  ],
  'mit6824:lecture-5':[
    ["What is a goroutine?","A lightweight concurrent execution managed by Go."],
    ["What does a channel let goroutines exchange?","Typed values and synchronization signals."],
    ["Why check the current term after a delayed Raft reply?","The node’s leadership or term may have changed."]
  ],
  'mit6824:lecture-6':[
    ["What triggers a Raft election?","A follower’s election timeout expires without sufficient leader contact."],
    ["Why randomize election timeouts?","To reduce repeated split votes."],
    ["How many votes does a candidate need in a five-node cluster?","Three votes, including its own."]
  ],
  'mit6824:lecture-7':[
    ["How does Raft identify a matching log prefix?","Compare the previous entry’s index and term."],
    ["Why use snapshots?","To compact the log while retaining the resulting state."],
    ["What does a state machine apply in order?","Committed log entries."]
  ],
  'mit6824:lecture-8':[
    ["What kind of namespace does ZooKeeper expose?","A hierarchy of data nodes called znodes."],
    ["When does an ephemeral znode disappear automatically?","When its owning session expires."],
    ["What should a client do after a one-time watch fires?","Read the latest state and renew the watch if needed."]
  ],
  'mit6824:lecture-9':[
    ["Where do writes enter a chain-replicated service?","At the head of the chain."],
    ["What does the tail establish for a write?","The write has propagated through the chain."],
    ["How can CRAQ serve a read of a clean object?","A replica can return its known committed version locally."]
  ],
  'mit6824:lecture-10':[
    ["What does separating compute from storage enable in Aurora?","Database instances and durable storage can scale or recover separately."],
    ["Why send log records instead of whole pages?","Small changes can require much less network traffic."],
    ["Where can data pages be reconstructed from the log?","At the storage nodes."]
  ],
  'mit6824:lecture-11':[
    ["What does Frangipani place below its file servers?","A shared virtual disk provided by Petal."],
    ["Why associate locks with cached file data?","To coordinate access to copies held by different servers."],
    ["Why flush dirty data before handing off a write lock?","The next holder needs to see the latest changes."]
  ],
  'mit6824:lecture-12':[
    ["Why must a transaction spanning shards have one outcome?","A partial commit could violate cross-shard invariants."],
    ["What does the coordinator collect before deciding to commit?","A successful prepare vote from every participant."],
    ["Why record the decision durably?","Recovery needs to preserve the agreed outcome."]
  ],
  'mit6824:lecture-13':[
    ["What does TrueTime return?","A bounded interval containing the current absolute time."],
    ["Why does Spanner use commit wait?","To ensure the commit timestamp is in the past before reporting success."],
    ["What does external consistency preserve?","The real-time order of transactions that do not overlap."]
  ],
  'mit6824:lecture-14':[
    ["What assumption makes optimistic concurrency control attractive?","Conflicting transactions are infrequent."],
    ["What does the validation phase check?","Whether the transaction can commit consistently with concurrent work."],
    ["What cost grows under heavy contention?","Aborted attempts and the work needed to retry them."]
  ],
  'mit6824:lecture-15':[
    ["What is an RDD?","An immutable distributed collection divided into partitions."],
    ["How can Spark reconstruct a lost partition?","Recompute it using its recorded lineage."],
    ["Why cache an intermediate data set?","Repeated computations can avoid rebuilding it."]
  ],
  'mit6824:lecture-16':[
    ["What happens on a typical cache miss?","The application reads storage and may refill the cache."],
    ["Why invalidate cached data after changing the database?","A future read should fetch the updated value."],
    ["What problem can a lease on a cache fill reduce?","Many clients fetching and refilling the same missing key."]
  ],
  'mit6824:lecture-17':[
    ["What makes one operation causally depend on another?","Program order or observing a result can link the two."],
    ["When can COPS expose a dependent write at another site?","After the required dependencies are visible there."],
    ["How does causal order treat unrelated concurrent operations?","It need not impose one order across all observers."]
  ],
  'mit6824:lecture-18':[
    ["What property does an append-only log promise?","New entries extend the prior history."],
    ["What does an inclusion proof establish?","A particular entry belongs to a specific log version."],
    ["Why compare log views among observers?","To check that they are seeing compatible histories."]
  ],
  'mit6824:lecture-19':[
    ["Why keep a shared transaction history?","Participants need a common record of prior transfers."],
    ["What does an unspent transaction output represent?","A previously created output available to be spent."],
    ["Why wait for multiple confirmations?","Recent history may change while participants converge on a chain."]
  ],
  'mit6824:lecture-20':[
    ["What does a naming system associate with a human-readable name?","A record identifying an owner or pointing to data."],
    ["Why store large data outside a shared ledger?","To reduce the amount every participant must replicate."],
    ["Why does the order of name registrations matter?","It determines which valid claim took effect first."]
  ],
  'mit6824:lecture-21':[
    ["What should a distributed systems demo state about failures?","Which faults the system is designed to tolerate."],
    ["How can a demo make a consistency claim observable?","Show a concrete sequence of writes and reads with expected outcomes."],
    ["Why compare the project with a baseline?","It helps separate the effect of the design from the workload itself."]
  ]
};
