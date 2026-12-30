// The part of the undefined behavior sanitizer that prints: the compiler calls it when a check fails.
// The messages repeat the ones of Clang, so the learner meets the same text in a terminal.
#include <cinttypes>
#include <cstdint>
#include <cstdio>
#include <cstdlib>

namespace {

struct Location {
    const char *file;
    std::uint32_t line;
    std::uint32_t column;
};
struct Type {
    std::uint16_t kind;
    std::uint16_t info;
    char name[1];
};
struct TypedData {
    Location location;
    const Type &type;
};
struct TwoTypesData {
    Location location;
    const Type &first;
    const Type &second;
};
struct MismatchData {
    Location location;
    const Type &type;
    unsigned char alignment;
    unsigned char kind;
};
using Value = std::uintptr_t;

bool isInteger(const Type &type) { return type.kind == 0; }
bool isSigned(const Type &type) { return isInteger(type) && (type.info & 1); }

/** A value wider than a pointer comes by its address. */
std::int64_t read(const Type &type, Value value) {
    unsigned bits = 1u << (type.info >> 1);
    if (bits > 32) return *reinterpret_cast<const std::int64_t *>(value);
    if (!isSigned(type)) return static_cast<std::uint32_t>(value);
    auto shift = 32 - bits;
    return static_cast<std::int32_t>(value << shift) >> shift;
}

struct Text {
    char data[32];
    Text(const Type &type, Value value) {
        auto number = read(type, value);
        if (isSigned(type)) std::snprintf(data, sizeof data, "%" PRId64, number);
        else std::snprintf(data, sizeof data, "%" PRIu64, static_cast<std::uint64_t>(number));
    }
};

template <class... Arguments>
[[noreturn]] void fail(const Location &location, const char *format, Arguments... arguments) {
    std::fflush(stdout);
    std::fprintf(stderr, "%s:%" PRIu32 ":%" PRIu32 ": runtime error: ", location.file, location.line, location.column);
    std::fprintf(stderr, format, arguments...);
    std::fputc('\n', stderr);
    __builtin_trap();
}

[[noreturn]] void overflow(const TypedData &data, Value left, const char *sign, Value right) {
    fail(data.location, "%s integer overflow: %s %s %s cannot be represented in type %s",
         isSigned(data.type) ? "signed" : "unsigned", Text(data.type, left).data, sign, Text(data.type, right).data,
         data.type.name);
}

} // namespace

#define HANDLER extern "C" [[noreturn, gnu::visibility("default")]] void

HANDLER __ubsan_handle_add_overflow_abort(TypedData *data, Value left, Value right) { overflow(*data, left, "+", right); }
HANDLER __ubsan_handle_sub_overflow_abort(TypedData *data, Value left, Value right) { overflow(*data, left, "-", right); }
HANDLER __ubsan_handle_mul_overflow_abort(TypedData *data, Value left, Value right) { overflow(*data, left, "*", right); }

HANDLER __ubsan_handle_negate_overflow_abort(TypedData *data, Value value) {
    fail(data->location, "negation of %s cannot be represented in type %s", Text(data->type, value).data, data->type.name);
}

HANDLER __ubsan_handle_divrem_overflow_abort(TypedData *data, Value left, Value right) {
    if (!isInteger(data->type) || read(data->type, right) != -1) fail(data->location, "division by zero");
    fail(data->location, "division of %s by -1 cannot be represented in type %s", Text(data->type, left).data, data->type.name);
}

HANDLER __ubsan_handle_shift_out_of_bounds_abort(TwoTypesData *data, Value left, Value right) {
    auto count = read(data->second, right);
    unsigned bits = 1u << (data->first.info >> 1);
    if (isSigned(data->second) && count < 0) fail(data->location, "shift exponent %s is negative", Text(data->second, right).data);
    if (static_cast<std::uint64_t>(count) >= bits)
        fail(data->location, "shift exponent %s is too large for %u-bit type %s", Text(data->second, right).data, bits, data->first.name);
    if (isSigned(data->first) && read(data->first, left) < 0)
        fail(data->location, "left shift of negative value %s", Text(data->first, left).data);
    fail(data->location, "left shift of %s by %s places cannot be represented in type %s", Text(data->first, left).data,
         Text(data->second, right).data, data->first.name);
}

HANDLER __ubsan_handle_out_of_bounds_abort(TwoTypesData *data, Value index) {
    fail(data->location, "index %s out of bounds for type %s", Text(data->second, index).data, data->first.name);
}

HANDLER __ubsan_handle_type_mismatch_v1_abort(MismatchData *data, Value pointer) {
    static const char *const kinds[] = {"load of", "store to", "reference binding to", "member access within", "member call on",
                                        "constructor call on", "downcast of", "downcast of", "upcast of", "cast to virtual base of",
                                        "_Nonnull binding to", "dynamic operation on"};
    if (!pointer) fail(data->location, "%s null pointer of type %s", kinds[data->kind], data->type.name);
    fail(data->location, "%s misaligned address 0x%08" PRIxPTR " for type %s", kinds[data->kind], pointer, data->type.name);
}

HANDLER __ubsan_handle_pointer_overflow_abort(TypedData *data, Value base, Value result) {
    if (!base) fail(data->location, "applying non-zero offset %" PRIuPTR " to null pointer", result);
    fail(data->location, "pointer index expression with base 0x%08" PRIxPTR " overflowed to 0x%08" PRIxPTR, base, result);
}

HANDLER __ubsan_handle_load_invalid_value_abort(TypedData *data, Value value) {
    fail(data->location, "load of value %s, which is not a valid value for type %s", Text(data->type, value).data, data->type.name);
}

HANDLER __ubsan_handle_float_cast_overflow_abort(TwoTypesData *data, Value) {
    fail(data->location, "value is outside the range of representable values of type %s", data->second.name);
}

HANDLER __ubsan_handle_vla_bound_not_positive_abort(TypedData *data, Value bound) {
    fail(data->location, "variable length array bound evaluates to non-positive value %s", Text(data->type, bound).data);
}

HANDLER __ubsan_handle_missing_return(TypedData *data) {
    fail(data->location, "execution reached the end of a value-returning function without returning a value");
}

HANDLER __ubsan_handle_builtin_unreachable(TypedData *data) {
    fail(data->location, "execution reached an unreachable program point");
}

HANDLER __ubsan_handle_nonnull_arg_abort(TypedData *data) {
    fail(data->location, "null pointer passed as an argument that must not be null");
}

HANDLER __ubsan_handle_alignment_assumption_abort(TypedData *data, Value pointer, Value, Value) {
    fail(data->location, "assumption of alignment for pointer 0x%08" PRIxPTR " of type %s failed", pointer, data->type.name);
}
