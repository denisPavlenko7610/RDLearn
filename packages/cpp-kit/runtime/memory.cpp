// Replaces operator new and delete in lessons: finds leaks, double deletes and writes outside a block.
// It prints codes such as "rdlearn:leak 2 48"; the runner turns them into sentences for the learner.
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <new>

extern "C" {
extern unsigned char __global_base;
extern unsigned char __heap_base;
[[noreturn]] void __real_exit(int code);
void __rdlearn_new_memory(void *data, std::size_t size);
bool __rdlearn_has_unfinished_threads();
}

namespace {

constexpr std::uint32_t alive = 0xA11CE5ED;
constexpr std::uint32_t released = 0xDEADB10C;
constexpr unsigned char freedByte = 0xDD;
constexpr unsigned char guardByte = 0xFD;
constexpr std::size_t guardSize = 16;
constexpr std::size_t quarantineLimit = 256;

struct alignas(16) Header {
    std::uint32_t state;
    std::uint32_t size;
    Header *previous;
    Header *next;
    void *start;
    bool array;
    bool reachable;
};

Header *blocks = nullptr;
Header *quarantine[quarantineLimit];
std::size_t quarantined = 0;
bool exitCalled = false;

[[noreturn]] void fail(const char *problem, std::size_t size) {
    std::fflush(stdout);
    std::fprintf(stderr, "rdlearn:%s %zu\n", problem, size);
    __builtin_trap();
}

unsigned char *dataOf(Header *block) { return reinterpret_cast<unsigned char *>(block + 1); }

void *allocate(std::size_t size, std::size_t alignment, bool array) noexcept {
    if (size > 0x20000000) return nullptr;
    if (alignment < alignof(Header)) alignment = alignof(Header);
    auto *start = static_cast<unsigned char *>(std::malloc(size + sizeof(Header) + guardSize + alignment));
    if (!start) return nullptr;
    auto data = (reinterpret_cast<std::uintptr_t>(start) + sizeof(Header) + alignment - 1) & ~(alignment - 1);
    auto *block = reinterpret_cast<Header *>(data) - 1;
    *block = {alive, static_cast<std::uint32_t>(size), nullptr, blocks, start, array, false};
    if (blocks) blocks->previous = block;
    blocks = block;
    std::memset(dataOf(block), 0xCD, size);
    __rdlearn_new_memory(dataOf(block), size);
    std::memset(dataOf(block) + size, guardByte, guardSize);
    return dataOf(block);
}

void retire(Header *block) {
    auto &place = quarantine[quarantined++ % quarantineLimit];
    if (place) {
        for (std::size_t i = 0; i < place->size; ++i)
            if (dataOf(place)[i] != freedByte) fail("write-after-delete", place->size);
        place->state = 0;
        std::free(place->start);
    }
    place = block;
}

void release(void *pointer, bool array) noexcept {
    if (!pointer) return;
    auto address = reinterpret_cast<std::uintptr_t>(pointer);
    if (address % alignof(Header) || address < reinterpret_cast<std::uintptr_t>(&__heap_base)) fail("foreign-delete", 0);
    auto *block = static_cast<Header *>(pointer) - 1;
    if (block->state == released) fail("double-delete", block->size);
    if (block->state != alive) fail("foreign-delete", 0);
    if (block->array != array) fail(array ? "array-delete-of-one" : "delete-of-array", block->size);
    for (std::size_t i = 0; i < guardSize; ++i)
        if (dataOf(block)[block->size + i] != guardByte) fail("write-past-block", block->size);
    if (block->previous) block->previous->next = block->next;
    else blocks = block->next;
    if (block->next) block->next->previous = block->previous;
    block->state = released;
    std::memset(dataOf(block), freedByte, block->size);
    retire(block);
}

/** A block that a global variable still points to is not lost. */
void markReachable(const unsigned char *from, const unsigned char *to) {
    for (; from + sizeof(void *) <= to; from += sizeof(void *)) {
        std::uintptr_t value;
        std::memcpy(&value, from, sizeof value);
        if (!value) continue;
        for (auto *block = blocks; block; block = block->next) {
            auto data = reinterpret_cast<std::uintptr_t>(dataOf(block));
            if (block->reachable || value < data || value > data + block->size) continue;
            block->reachable = true;
            markReachable(dataOf(block), dataOf(block) + block->size);
        }
    }
}

/** The first global object of the program is the last to go. */
struct Report {
    ~Report() {
        if (exitCalled || !blocks || __rdlearn_has_unfinished_threads()) return;
        std::size_t scanned = 0;
        for (auto *block = blocks; block; block = block->next) ++scanned;
        if (scanned > 20'000) return;
        markReachable(&__global_base, &__heap_base);
        std::size_t count = 0;
        std::size_t bytes = 0;
        for (auto *block = blocks; block; block = block->next) {
            if (block->reachable) continue;
            ++count;
            bytes += block->size;
        }
        if (!count) return;
        std::fflush(stdout);
        std::fprintf(stderr, "rdlearn:leak %zu %zu\n", count, bytes);
    }
};

[[gnu::init_priority(101)]] Report report;

void *allocateOrThrow(std::size_t size, std::size_t alignment, bool array) {
    for (;;) {
        if (void *data = allocate(size, alignment, array)) return data;
        auto handler = std::get_new_handler();
        if (!handler) throw std::bad_alloc();
        handler();
    }
}

} // namespace

extern "C" [[noreturn]] void __wrap_exit(int code) {
    exitCalled = true;
    __real_exit(code);
}

void *operator new(std::size_t size) { return allocateOrThrow(size, 0, false); }
void *operator new[](std::size_t size) { return allocateOrThrow(size, 0, true); }
void *operator new(std::size_t size, std::align_val_t to) { return allocateOrThrow(size, std::size_t(to), false); }
void *operator new[](std::size_t size, std::align_val_t to) { return allocateOrThrow(size, std::size_t(to), true); }
void *operator new(std::size_t size, const std::nothrow_t &) noexcept { return allocate(size, 0, false); }
void *operator new[](std::size_t size, const std::nothrow_t &) noexcept { return allocate(size, 0, true); }

void operator delete(void *pointer) noexcept { release(pointer, false); }
void operator delete[](void *pointer) noexcept { release(pointer, true); }
void operator delete(void *pointer, std::size_t) noexcept { release(pointer, false); }
void operator delete[](void *pointer, std::size_t) noexcept { release(pointer, true); }
void operator delete(void *pointer, std::align_val_t) noexcept { release(pointer, false); }
void operator delete[](void *pointer, std::align_val_t) noexcept { release(pointer, true); }
void operator delete(void *pointer, std::size_t, std::align_val_t) noexcept { release(pointer, false); }
void operator delete[](void *pointer, std::size_t, std::align_val_t) noexcept { release(pointer, true); }
void operator delete(void *pointer, const std::nothrow_t &) noexcept { release(pointer, false); }
void operator delete[](void *pointer, const std::nothrow_t &) noexcept { release(pointer, true); }
