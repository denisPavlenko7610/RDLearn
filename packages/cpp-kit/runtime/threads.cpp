// Threads of the lessons. A browser gives the program one thread, so its own threads take turns: the next one works
// when the current one waits for a mutex, a signal, an alarm or the end of another thread. The order never changes.
// The thread sanitizer of the compiler reports accesses to memory: two of them that no `join`, mutex or atomic puts in
// order are a race, even though here they never happen at the same moment.
// It prints codes such as "rdlearn:race 1 2 4"; the runner turns them into sentences for the learner.
#include <cerrno>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <exception>
#include <pthread.h>
#include <sched.h>
#include <wasi/api.h>

// The runner keeps a stack for every thread: this one stops, the other one goes on from where it stopped.
extern "C" [[clang::import_module("rdlearn"), clang::import_name("switch")]] void switchThread(int from, int to);
// Only a program that starts threads imports it.
extern "C" [[clang::import_module("rdlearn"), clang::import_name("threads")]] void markThreads();

/** What libc++abi keeps for one thread: the exceptions that are caught or on their way. */
struct Exceptions {
    void *caught;
    unsigned uncaught;
};
extern "C" Exceptions *__cxa_get_globals();

namespace {

[[noreturn]] void fail(const char *problem, int first = 0, int second = 0, int size = 0) {
    std::fflush(stdout);
    std::fprintf(stderr, "rdlearn:%s %d %d %d\n", problem, first, second, size);
    __builtin_trap();
}

constexpr int maxThreads = 256;
constexpr int maxKeys = 32;

/** What a thread knows about the others: up to which of their moments everything has already happened for it. */
struct Clock {
    std::uint32_t times[maxThreads];

    void merge(const Clock &other) {
        for (int i = 0; i < maxThreads; ++i)
            if (times[i] < other.times[i]) times[i] = other.times[i];
    }
};

struct Thread {
    enum Reason { Nothing, Join, Mutex, Signal, Sleep };
    int number;
    bool isFinished;
    void *stack;
    void *(*body)(void *);
    void *argument;
    void *result;
    void *values[maxKeys];
    /** What the thread waits for, and when it stops waiting. */
    Reason reason;
    const void *address;
    int other;
    unsigned ticket;
    std::uint64_t wakeAt;
    bool isLate;
    Thread *next;
    int held;
    Clock clock;
};

constexpr std::size_t stackSize = 256 * 1024;
constexpr std::uint32_t stackMark = 0x5afe57ac;
unsigned tickets = 0;

Thread mainThread = {.clock = {{1}}};
Thread *threads[maxThreads] = {&mainThread};
int threadCount = 1;
Thread *current = &mainThread;
void (*destructors[maxKeys])(void *);
int keyCount = 1;

/** What the thread does from now on is not covered by what it has already told the others. */
void nextMoment() { ++current->clock.times[current->number]; }

/** Finds what belongs to an address: open addressing, never shrinks. */
template <class Value>
class Table {
public:
    Value *find(std::uintptr_t key) {
        if (!capacity_) return nullptr;
        for (std::size_t i = place(key);; i = (i + 1) & (capacity_ - 1)) {
            if (slots_[i].key == key) return &slots_[i].value;
            if (!slots_[i].key) return nullptr;
        }
    }

    Value &get(std::uintptr_t key) {
        if (Value *found = find(key)) return *found;
        if ((count_ + 1) * 2 > capacity_) grow();
        std::size_t i = place(key);
        while (slots_[i].key) i = (i + 1) & (capacity_ - 1);
        ++count_;
        slots_[i].key = key;
        return slots_[i].value;
    }

    template <class Action>
    void each(Action action) {
        for (std::size_t i = 0; i < capacity_; ++i)
            if (slots_[i].key) action(slots_[i].key, slots_[i].value);
    }

private:
    struct Slot {
        std::uintptr_t key;
        Value value;
    };

    std::size_t place(std::uintptr_t key) const { return (key * 2654435761u >> 7) & (capacity_ - 1); }

    void grow() {
        Slot *old = slots_;
        std::size_t size = capacity_;
        capacity_ = size ? size * 2 : 256;
        slots_ = static_cast<Slot *>(std::calloc(capacity_, sizeof(Slot)));
        if (!slots_) fail("too-many-threads");
        for (std::size_t n = 0; n < size; ++n) {
            if (!old[n].key) continue;
            std::size_t i = place(old[n].key);
            while (slots_[i].key) i = (i + 1) & (capacity_ - 1);
            slots_[i] = old[n];
        }
        std::free(old);
    }

    Slot *slots_ = nullptr;
    std::size_t capacity_ = 0;
    std::size_t count_ = 0;
};

// Order between threads -----------------------------------------------------------------------------------------------

Table<Clock *> moments;

/** "Everything I did is visible to whoever takes this next." */
void give(const void *address, bool keep = true) {
    Clock *&clock = moments.get(reinterpret_cast<std::uintptr_t>(address));
    if (!clock) clock = static_cast<Clock *>(std::calloc(1, sizeof(Clock)));
    if (!keep) std::memset(clock, 0, sizeof *clock);
    clock->merge(current->clock);
    nextMoment();
}

void take(const void *address) {
    if (Clock **clock = moments.find(reinterpret_cast<std::uintptr_t>(address))) current->clock.merge(**clock);
}

// Accesses to memory --------------------------------------------------------------------------------------------------

struct Access {
    std::uint32_t moment;
    std::uint8_t thread;
    std::uint8_t bytes;
    bool isWrite;
    bool isAtomic;
};

constexpr std::uintptr_t cellSize = 4;
constexpr int accessesPerCell = 4;
struct Cell {
    Access accesses[accessesPerCell];
    std::uint8_t next;
};
Table<Cell> memory;

void look(std::uintptr_t cell, std::uint8_t bytes, bool isWrite, bool isAtomic, int size) {
    Cell &known = memory.get(cell + 1);
    Access *place = nullptr;
    for (Access &old : known.accesses) {
        if (!old.moment) {
            if (!place) place = &old;
            continue;
        }
        if (old.thread == current->number) {
            if (old.bytes == bytes && old.isWrite == isWrite && old.isAtomic == isAtomic) place = &old;
            continue;
        }
        if (!(old.bytes & bytes) || !(old.isWrite || isWrite) || (old.isAtomic && isAtomic)) continue;
        if (old.moment > current->clock.times[old.thread]) fail("race", old.thread, current->number, size);
    }
    if (!place) place = &known.accesses[known.next++ % accessesPerCell];
    *place = {current->clock.times[current->number], std::uint8_t(current->number), bytes, isWrite, isAtomic};
}

void touch(const void *address, std::size_t size, bool isWrite, bool isAtomic = false) {
    if (threadCount == 1) return;
    auto from = reinterpret_cast<std::uintptr_t>(address);
    auto to = from + size;
    for (auto cell = from & ~(cellSize - 1); cell < to; cell += cellSize) {
        std::uint8_t bytes = 0;
        for (std::uintptr_t i = 0; i < cellSize; ++i)
            if (cell + i >= from && cell + i < to) bytes |= 1 << i;
        look(cell, bytes, isWrite, isAtomic, int(size));
    }
}

/** The next owner of this memory has nothing in common with the last one. */
void forget(std::uintptr_t from, std::uintptr_t to) {
    memory.each([&](std::uintptr_t key, Cell &cell) {
        if (key - 1 >= (from & ~(cellSize - 1)) && key - 1 < to) cell = {};
    });
}

// Taking turns --------------------------------------------------------------------------------------------------------

/** Only one thread works at a time. The next one gets its turn when the current one has to wait. */
struct Queue {
    Thread *first;
    Thread *last;

    void push(Thread *thread) {
        thread->next = nullptr;
        if (last) last->next = thread;
        else first = thread;
        last = thread;
    }

    Thread *pop() {
        Thread *thread = first;
        if (!thread) return nullptr;
        first = thread->next;
        if (!first) last = nullptr;
        return thread;
    }
};

Queue ready;
std::uint64_t skipped = 0;
/** How many times in a row threads only looked whether something has changed. */
unsigned idle = 0;

std::uint64_t now(clockid_t clock) {
    __wasi_timestamp_t time = 0;
    (void)__wasi_clock_time_get(clock == CLOCK_REALTIME ? __WASI_CLOCKID_REALTIME : __WASI_CLOCKID_MONOTONIC, 1, &time);
    return time + skipped;
}

void wake(Thread *thread, bool isLate = false) {
    thread->reason = Thread::Nothing;
    thread->wakeAt = 0;
    thread->isLate = isLate;
    ready.push(thread);
}

/** Nobody can go on: says what each thread waits for. */
[[noreturn]] void reportStuck() {
    std::fflush(stdout);
    std::fprintf(stderr, "rdlearn:stuck\n");
    for (int i = 0; i < threadCount; ++i) {
        const Thread &thread = *threads[i];
        if (thread.reason == Thread::Join) std::fprintf(stderr, "rdlearn:waits-thread %d %d\n", i, thread.other);
        if (thread.reason == Thread::Mutex) std::fprintf(stderr, "rdlearn:waits-mutex %d %d\n", i, thread.other);
        if (thread.reason == Thread::Signal) std::fprintf(stderr, "rdlearn:waits-signal %d\n", i);
    }
    __builtin_trap();
}

/** Nobody sleeps for real: when everybody waits, the clock jumps to the first alarm. */
Thread *chooseNext() {
    Thread *sleeper = nullptr;
    for (int i = 0; i < threadCount; ++i)
        if (threads[i]->wakeAt && (!sleeper || threads[i]->wakeAt < sleeper->wakeAt)) sleeper = threads[i];
    if (sleeper) {
        std::uint64_t time = now(CLOCK_MONOTONIC);
        bool isBored = !ready.first || idle > 1000;
        if (isBored && sleeper->wakeAt > time) skipped += sleeper->wakeAt - time;
        if (isBored || sleeper->wakeAt <= time) wake(sleeper, true);
    }
    if (Thread *next = ready.pop()) return next;
    reportStuck();
}

void *stackPointer() {
    void *place;
    asm volatile("global.get __stack_pointer\n local.set %0" : "=r"(place));
    return place;
}
void moveStackPointer(void *place) { asm volatile("local.get %0\n global.set __stack_pointer" : : "r"(place)); }

/** The current thread stops here until somebody gives it a turn again. */
[[gnu::noinline]] void giveTurn() {
    Thread *self = current;
    Thread *next = chooseNext();
    if (next == self) return;
    void *place = stackPointer();
    Exceptions &exceptions = *__cxa_get_globals();
    Exceptions own = exceptions;
    exceptions = {};
    switchThread(self->number, next->number);
    exceptions = own;
    moveStackPointer(place);
    current = self;
}

/** Waits for the reason to pass; the answer is false when the alarm rang first. */
bool wait(Thread::Reason reason, const void *address, int other, std::uint64_t until = 0) {
    current->reason = reason;
    current->address = address;
    current->other = other;
    current->wakeAt = until;
    current->ticket = ++tickets;
    giveTurn();
    idle = 0;
    return !current->isLate;
}

/** Wakes the thread that has waited for this address longer than the others. */
bool wakeOne(Thread::Reason reason, const void *address) {
    Thread *found = nullptr;
    for (int i = 0; i < threadCount; ++i) {
        Thread *thread = threads[i];
        if (thread->reason != reason || thread->address != address) continue;
        if (!found || thread->ticket < found->ticket) found = thread;
    }
    if (found) wake(found);
    return found;
}

/** A thread that looks at the same value again and again lets the others change it. */
void giveWay() {
    ++idle;
    if (threadCount == 1) return;
    ready.push(current);
    giveTurn();
}

[[gnu::noinline]] void work(Thread *thread) {
    try {
        thread->result = thread->body(thread->argument);
    } catch (...) {
        std::terminate();
    }
    for (int round = 0; round < 4; ++round) {
        for (int key = 1; key < keyCount; ++key) {
            void *value = thread->values[key];
            thread->values[key] = nullptr;
            if (value && destructors[key]) destructors[key](value);
        }
    }
    if (*reinterpret_cast<std::uint32_t *>(thread->stack) != stackMark) fail("stack", thread->number);
    thread->isFinished = true;
    while (wakeOne(Thread::Join, thread)) continue;
}

// Mutexes -------------------------------------------------------------------------------------------------------------

struct Lock {
    Thread *owner;
    int depth;
};
Table<Lock> locks;
Lock &lockOf(const pthread_mutex_t *mutex) { return locks.get(reinterpret_cast<std::uintptr_t>(mutex)); }

struct Order {
    const void *first;
    const void *second;
    int thread;
};
constexpr int maxOrders = 256;
Order orders[maxOrders];
int orderCount = 0;

/** Two threads that take the same two mutexes in a different order will wait for each other one day. */
void rememberOrder(const void *mutex) {
    if (current->held == 0 || threadCount == 1) return;
    locks.each([&](std::uintptr_t key, Lock &lock) {
        auto *held = reinterpret_cast<const void *>(key);
        if (lock.owner != current || held == mutex) return;
        for (int i = 0; i < orderCount; ++i) {
            const Order &old = orders[i];
            if (old.first == mutex && old.second == held && old.thread != current->number)
                fail("lock-order", old.thread, current->number);
            if (old.first == held && old.second == mutex && old.thread == current->number) return;
        }
        if (orderCount < maxOrders) orders[orderCount++] = {held, mutex, current->number};
    });
}

int acquire(pthread_mutex_t *mutex, bool canWait) {
    if (lockOf(mutex).owner == current && (mutex->__u.__i[0] & 3) != PTHREAD_MUTEX_RECURSIVE) {
        if (!canWait) return EBUSY;
        fail("self-deadlock", current->number);
    }
    while (lockOf(mutex).owner && lockOf(mutex).owner != current) {
        if (!canWait) return EBUSY;
        wait(Thread::Mutex, mutex, lockOf(mutex).owner->number);
    }
    if (canWait && !lockOf(mutex).owner) rememberOrder(mutex);
    if (!lockOf(mutex).owner) take(mutex);
    lockOf(mutex) = {current, lockOf(mutex).depth + 1};
    ++current->held;
    return 0;
}

int release(pthread_mutex_t *mutex) {
    Lock &lock = lockOf(mutex);
    if (lock.owner != current) fail("foreign-unlock", current->number);
    --current->held;
    if (--lock.depth == 0) {
        lock.owner = nullptr;
        if (threadCount > 1) {
            give(mutex);
            wakeOne(Thread::Mutex, mutex);
        }
    }
    return 0;
}

std::uint64_t nanoseconds(const timespec &time) { return std::uint64_t(time.tv_sec) * 1'000'000'000 + time.tv_nsec; }

/** Alarms ring by one clock, whichever clock the program asked for. */
std::uint64_t alarm(const timespec &until, clockid_t clock) {
    std::uint64_t moment = now(clock);
    std::uint64_t end = nanoseconds(until);
    return now(CLOCK_MONOTONIC) + (end > moment ? end - moment : 0);
}

int waitSignal(pthread_cond_t *condition, pthread_mutex_t *mutex, std::uint64_t until) {
    release(mutex);
    bool isInTime = wait(Thread::Signal, condition, 0, until);
    acquire(mutex, true);
    return isInTime ? 0 : ETIMEDOUT;
}

} // namespace

extern "C" {

/** The runner calls it for a new thread; the answer is the thread that works next. */
[[clang::export_name("rdlearn_thread")]] int rdlearnThread(int number) {
    current = threads[number];
    moveStackPointer(static_cast<char *>(current->stack) + stackSize);
    work(threads[number]);
    return chooseNext()->number;
}

int pthread_create(pthread_t *answer, const pthread_attr_t *, void *(*body)(void *), void *argument) {
    if (threadCount == maxThreads) return EAGAIN;
    auto *thread = static_cast<Thread *>(std::calloc(1, sizeof(Thread)));
    void *stack = std::malloc(stackSize);
    if (!thread || !stack) return EAGAIN;
    *static_cast<std::uint32_t *>(stack) = stackMark;
    thread->number = threadCount;
    thread->stack = stack;
    thread->body = body;
    thread->argument = argument;
    thread->clock = current->clock;
    thread->clock.times[thread->number] = 1;
    threads[threadCount++] = thread;
    nextMoment();
    ready.push(thread);
    markThreads();
    *answer = reinterpret_cast<pthread_t>(thread);
    return 0;
}

int pthread_join(pthread_t handle, void **result) {
    auto *thread = reinterpret_cast<Thread *>(handle);
    if (thread == current) return EDEADLK;
    if (!thread->isFinished) wait(Thread::Join, thread, thread->number);
    current->clock.merge(thread->clock);
    if (result) *result = thread->result;
    if (thread->stack) {
        auto from = reinterpret_cast<std::uintptr_t>(thread->stack);
        forget(from, from + stackSize);
        std::free(thread->stack);
        thread->stack = nullptr;
    }
    return 0;
}

int pthread_detach(pthread_t) { return 0; }

pthread_t pthread_self() { return reinterpret_cast<pthread_t>(current); }
int pthread_equal(pthread_t first, pthread_t second) { return first == second; }

int pthread_key_create(pthread_key_t *key, void (*destructor)(void *)) {
    if (keyCount == maxKeys) return EAGAIN;
    destructors[keyCount] = destructor;
    *key = keyCount++;
    return 0;
}
int pthread_key_delete(pthread_key_t) { return 0; }
void *pthread_getspecific(pthread_key_t key) { return current->values[key]; }
int pthread_setspecific(pthread_key_t key, const void *value) {
    current->values[key] = const_cast<void *>(value);
    return 0;
}

int pthread_mutex_lock(pthread_mutex_t *mutex) { return acquire(mutex, true); }
int pthread_mutex_trylock(pthread_mutex_t *mutex) { return acquire(mutex, false); }
int pthread_mutex_unlock(pthread_mutex_t *mutex) { return release(mutex); }
int pthread_mutex_destroy(pthread_mutex_t *mutex) {
    if (Lock *lock = locks.find(reinterpret_cast<std::uintptr_t>(mutex))) *lock = {};
    return 0;
}

int pthread_cond_wait(pthread_cond_t *condition, pthread_mutex_t *mutex) { return waitSignal(condition, mutex, 0); }
int pthread_cond_timedwait(pthread_cond_t *condition, pthread_mutex_t *mutex, const timespec *until) {
    return waitSignal(condition, mutex, alarm(*until, CLOCK_REALTIME));
}
int pthread_cond_clockwait(pthread_cond_t *condition, pthread_mutex_t *mutex, clockid_t clock, const timespec *until) {
    return waitSignal(condition, mutex, alarm(*until, clock));
}
int pthread_cond_signal(pthread_cond_t *condition) {
    wakeOne(Thread::Signal, condition);
    return 0;
}
int pthread_cond_broadcast(pthread_cond_t *condition) {
    while (wakeOne(Thread::Signal, condition)) continue;
    return 0;
}
int pthread_cond_destroy(pthread_cond_t *) { return 0; }

int sched_yield() {
    giveWay();
    return 0;
}

int nanosleep(const timespec *time, timespec *) {
    if (threadCount == 1) skipped += nanoseconds(*time);
    else wait(Thread::Sleep, nullptr, 0, now(CLOCK_MONOTONIC) + nanoseconds(*time));
    return 0;
}
int clock_nanosleep(clockid_t clock, int flags, const timespec *time, timespec *) {
    if (!flags) return nanosleep(time, nullptr);
    std::uint64_t moment = now(CLOCK_MONOTONIC);
    std::uint64_t rest = alarm(*time, clock) - moment;
    timespec left = {time_t(rest / 1'000'000'000), long(rest % 1'000'000'000)};
    return nanosleep(&left, nullptr);
}
int clock_gettime(clockid_t clock, timespec *answer) {
    std::uint64_t time = now(clock);
    *answer = {time_t(time / 1'000'000'000), long(time % 1'000'000'000)};
    return 0;
}

/** A static variable of a function is ready for every thread that comes later. */
void __real___cxa_guard_release(std::uint64_t *guard);
void __wrap___cxa_guard_release(std::uint64_t *guard) {
    __real___cxa_guard_release(guard);
    give(guard);
}

void __real__ZNSt3__211__call_onceERVmPvPFvS2_E(volatile unsigned long *flag, void *argument, void (*body)(void *));
void __wrap__ZNSt3__211__call_onceERVmPvPFvS2_E(volatile unsigned long *flag, void *argument, void (*body)(void *)) {
    __real__ZNSt3__211__call_onceERVmPvPFvS2_E(flag, argument, body);
    give(const_cast<unsigned long *>(flag));
}

/** A thread that the program did not wait for takes its memory along: that is not a leak of the learner. */
bool __rdlearn_has_unfinished_threads() {
    for (int i = 1; i < threadCount; ++i)
        if (!threads[i]->isFinished) return true;
    return false;
}

// The thread sanitizer calls these for every access to memory that threads could share.
void __rdlearn_new_memory(void *data, std::size_t size) {
    if (threadCount > 1) {
        auto from = reinterpret_cast<std::uintptr_t>(data) & ~(cellSize - 1);
        for (auto cell = from; cell < reinterpret_cast<std::uintptr_t>(data) + size; cell += cellSize)
            if (Cell *known = memory.find(cell + 1)) *known = {};
    }
}
void __tsan_init() {}

#define RDLEARN_ACCESS(size) \
    void __tsan_read##size(void *address) { touch(address, size, false); } \
    void __tsan_write##size(void *address) { touch(address, size, true); } \
    void __tsan_unaligned_read##size(void *address) { touch(address, size, false); } \
    void __tsan_unaligned_write##size(void *address) { touch(address, size, true); } \
    void __tsan_read_write##size(void *address) { touch(address, size, true); } \
    void __tsan_unaligned_read_write##size(void *address) { touch(address, size, true); }
RDLEARN_ACCESS(1)
RDLEARN_ACCESS(2)
RDLEARN_ACCESS(4)
RDLEARN_ACCESS(8)
RDLEARN_ACCESS(16)

void __tsan_vptr_read(void **address) { touch(address, sizeof(void *), false); }
void __tsan_vptr_update(void **address, void *value) {
    if (*address != value) touch(address, sizeof(void *), true);
}
void *__tsan_memcpy(void *to, const void *from, std::size_t size) {
    touch(from, size, false);
    touch(to, size, true);
    return std::memcpy(to, from, size);
}
void *__tsan_memmove(void *to, const void *from, std::size_t size) {
    touch(from, size, false);
    touch(to, size, true);
    return std::memmove(to, from, size);
}
void *__tsan_memset(void *to, int value, std::size_t size) {
    touch(to, size, true);
    return std::memset(to, value, size);
}

// Atomics: `order` is one of the __ATOMIC_ constants. A release gives, an acquire takes, a relaxed one does neither.
#define RDLEARN_TAKES(order) ((order) == __ATOMIC_ACQUIRE || (order) == __ATOMIC_CONSUME || (order) >= __ATOMIC_ACQ_REL)
#define RDLEARN_GIVES(order) ((order) >= __ATOMIC_RELEASE)
#define RDLEARN_CHANGE(type, bits, name, expression) \
    type __tsan_atomic##bits##_##name(volatile type *place, type value, int order) { \
        touch(const_cast<type *>(place), sizeof(type), true, true); \
        if (RDLEARN_TAKES(order)) take(const_cast<type *>(place)); \
        type old = *place; \
        *place = expression; \
        idle = 0; \
        if (RDLEARN_GIVES(order)) give(const_cast<type *>(place)); \
        return old; \
    }
#define RDLEARN_ATOMIC(type, bits) \
    type __tsan_atomic##bits##_load(const volatile type *place, int order) { \
        touch(const_cast<const type *>(place), sizeof(type), false, true); \
        if (++idle % 64 == 0) giveWay(); \
        if (RDLEARN_TAKES(order)) take(const_cast<const type *>(place)); \
        return *place; \
    } \
    void __tsan_atomic##bits##_store(volatile type *place, type value, int order) { \
        touch(const_cast<type *>(place), sizeof(type), true, true); \
        *place = value; \
        idle = 0; \
        if (RDLEARN_GIVES(order)) give(const_cast<type *>(place), false); \
    } \
    RDLEARN_CHANGE(type, bits, exchange, value) \
    RDLEARN_CHANGE(type, bits, fetch_add, type(old + value)) \
    RDLEARN_CHANGE(type, bits, fetch_sub, type(old - value)) \
    RDLEARN_CHANGE(type, bits, fetch_and, type(old & value)) \
    RDLEARN_CHANGE(type, bits, fetch_or, type(old | value)) \
    RDLEARN_CHANGE(type, bits, fetch_xor, type(old ^ value)) \
    RDLEARN_CHANGE(type, bits, fetch_nand, type(~(old & value))) \
    type __tsan_atomic##bits##_compare_exchange_val(volatile type *place, type expected, type value, int order, \
                                                    int failOrder) { \
        type old = *place; \
        bool isSame = old == expected; \
        touch(const_cast<type *>(place), sizeof(type), isSame, true); \
        if (RDLEARN_TAKES(isSame ? order : failOrder)) take(const_cast<type *>(place)); \
        if (!isSame) return old; \
        *place = value; \
        idle = 0; \
        if (RDLEARN_GIVES(order)) give(const_cast<type *>(place)); \
        return old; \
    }
RDLEARN_ATOMIC(std::uint8_t, 8)
RDLEARN_ATOMIC(std::uint16_t, 16)
RDLEARN_ATOMIC(std::uint32_t, 32)
RDLEARN_ATOMIC(std::uint64_t, 64)

void __tsan_atomic_thread_fence(int) {}
void __tsan_atomic_signal_fence(int) {}
}
