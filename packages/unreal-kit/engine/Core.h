// The teaching model of Unreal Engine: the names and the order of calls are real, the code is written for the lessons.
// This file holds the base: text, containers, math, the log and the checks.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <initializer_list>
#include <limits>
#include <map>
#include <memory>
#include <optional>
#include <set>
#include <string>
#include <type_traits>
#include <typeinfo>
#include <utility>
#include <vector>

using int8 = std::int8_t;
using int16 = std::int16_t;
using int32 = std::int32_t;
using int64 = std::int64_t;
using uint8 = std::uint8_t;
using uint16 = std::uint16_t;
using uint32 = std::uint32_t;
using uint64 = std::uint64_t;
using TCHAR = char16_t;
using SIZE_T = std::size_t;

#define TEXT_PASTE(Text) u##Text
#define TEXT(Text) TEXT_PASTE(Text)
#define TEXT_OF(Name) u"" #Name
#define FORCEINLINE inline
#define UE_JOIN_NAMES(A, B) A##B
#define UE_JOIN(A, B) UE_JOIN_NAMES(A, B)
#define PURE_VIRTUAL(Name, ...) \
    { __VA_ARGS__ }

inline constexpr int32 INDEX_NONE = -1;
template <typename T> struct TNumericLimits {
    static constexpr T Max() { return std::numeric_limits<T>::max(); }
    static constexpr T Min() { return std::numeric_limits<T>::min(); }
    static constexpr T Lowest() { return std::numeric_limits<T>::lowest(); }
};
inline constexpr float UE_PI = 3.1415926535897932f;
#define PI UE_PI
inline constexpr float UE_SMALL_NUMBER = 1.e-8f;
inline constexpr float UE_KINDA_SMALL_NUMBER = 1.e-4f;
#define KINDA_SMALL_NUMBER UE_KINDA_SMALL_NUMBER

extern template class std::basic_string<char16_t>;

namespace Model {

std::string Narrow(std::u16string_view Text);
std::u16string Widen(std::string_view Text);
void Print(const std::string& Line);
[[noreturn]] void Fail(const std::string& Message);
char16_t ToLower(char16_t Letter);
char16_t ToUpper(char16_t Letter);
std::u16string LowerCase(std::u16string Text);
[[noreturn]] void FailIndex(int32 Index, int32 Size);

/** One value of printf: the format decides how to show it. */
struct FFormatValue {
    enum { Integer, Real, Text } Kind;
    long long Number = 0;
    double Fraction = 0;
    std::string Letters;

    template <typename T>
        requires(std::is_integral_v<T> || std::is_enum_v<T>)
    FFormatValue(T Value) : FFormatValue(static_cast<long long>(Value)) {}
    FFormatValue(long long Value);
    FFormatValue(double Value);
    FFormatValue(const TCHAR* Value);
    FFormatValue(const FFormatValue&);
    ~FFormatValue();
};

template <typename T> FFormatValue MakeFormatValue(const T& Value) {
    static_assert(!std::is_class_v<T>, "printf takes simple values: a string is passed with a star, *Name");
    static_assert(!std::is_same_v<std::decay_t<T>, const char*> && !std::is_same_v<std::decay_t<T>, char*>,
                  "a string for the engine is written as TEXT(\"...\")");
    if constexpr (!std::is_class_v<T>) return FFormatValue(Value);
    else return FFormatValue(0);
}

std::string FormatValues(std::u16string_view Pattern, const std::vector<FFormatValue>& Values);

template <typename... Types> std::string Format(const TCHAR* Pattern, const Types&... Values) {
    return FormatValues(Pattern, {MakeFormatValue(Values)...});
}

} // namespace Model

// ---- Checks ----

namespace Model {
[[noreturn]] void FailCheck(const char* Expression, const char* File, int Line, const std::string& Message = {});
bool ReportEnsure(const char* Expression, const char* File, int Line, const std::string& Message = {});
} // namespace Model

#define check(Expression) ((Expression) ? void() : Model::FailCheck(#Expression, __FILE_NAME__, __LINE__))
#define checkf(Expression, Pattern, ...)                                                                               \
    ((Expression) ? void()                                                                                             \
                  : Model::FailCheck(#Expression, __FILE_NAME__, __LINE__,                                             \
                                     Model::Format(Pattern __VA_OPT__(, ) __VA_ARGS__)))
#define verify(Expression) check(Expression)
#define ensure(Expression) ((Expression) || Model::ReportEnsure(#Expression, __FILE_NAME__, __LINE__))
#define ensureMsgf(Expression, Pattern, ...)                                                                           \
    ((Expression) || Model::ReportEnsure(#Expression, __FILE_NAME__, __LINE__,                                         \
                                         Model::Format(Pattern __VA_OPT__(, ) __VA_ARGS__)))
#define checkNoEntry() Model::FailCheck("checkNoEntry()", __FILE_NAME__, __LINE__)

// ---- Containers ----

template <typename T> class TArray {
public:
    TArray() = default;
    TArray(std::initializer_list<T> List) : Items(List) {}

    int32 Add(const T& Item) { return Items.push_back(Item), Num() - 1; }
    int32 Add(T&& Item) { return Items.push_back(std::move(Item)), Num() - 1; }
    template <typename... Args> int32 Emplace(Args&&... Values) {
        return Items.emplace_back(std::forward<Args>(Values)...), Num() - 1;
    }
    T& AddDefaulted_GetRef() { return Items.emplace_back(); }
    int32 AddUnique(const T& Item) {
        const int32 Index = Find(Item);
        return Index == INDEX_NONE ? Add(Item) : Index;
    }
    void Append(const TArray& Other) { Items.insert(Items.end(), Other.Items.begin(), Other.Items.end()); }
    void Insert(const T& Item, int32 Index) {
        if (Index < 0 || Index > Num()) OutOfBounds(Index);
        Items.insert(Items.begin() + Index, Item);
    }

    int32 Num() const { return static_cast<int32>(Items.size()); }
    bool IsEmpty() const { return Items.empty(); }
    bool IsValidIndex(int32 Index) const { return Index >= 0 && Index < Num(); }
    T& operator[](int32 Index) { return Items[Checked(Index)]; }
    const T& operator[](int32 Index) const { return Items[Checked(Index)]; }
    T& Last(int32 FromEnd = 0) { return (*this)[Num() - 1 - FromEnd]; }
    const T& Last(int32 FromEnd = 0) const { return (*this)[Num() - 1 - FromEnd]; }
    T* GetData() { return Items.data(); }
    int32 Max() const { return static_cast<int32>(Items.capacity()); }

    int32 Find(const T& Item) const {
        const auto Place = std::ranges::find(Items, Item);
        return Place == Items.end() ? INDEX_NONE : static_cast<int32>(Place - Items.begin());
    }
    bool Contains(const T& Item) const { return Find(Item) != INDEX_NONE; }
    template <typename F> T* FindByPredicate(F Test) {
        const auto Place = std::ranges::find_if(Items, Test);
        return Place == Items.end() ? nullptr : &*Place;
    }
    template <typename F> const T* FindByPredicate(F Test) const {
        return const_cast<TArray*>(this)->FindByPredicate(Test);
    }
    template <typename F> int32 IndexOfByPredicate(F Test) const {
        const auto Place = std::ranges::find_if(Items, Test);
        return Place == Items.end() ? INDEX_NONE : static_cast<int32>(Place - Items.begin());
    }
    template <typename F> bool ContainsByPredicate(F Test) const { return IndexOfByPredicate(Test) != INDEX_NONE; }
    template <typename F> TArray FilterByPredicate(F Test) const {
        TArray Result;
        std::ranges::copy_if(Items, std::back_inserter(Result.Items), Test);
        return Result;
    }

    int32 Remove(const T& Item) {
        const T Copy = Item;
        return static_cast<int32>(std::erase(Items, Copy));
    }
    template <typename F> int32 RemoveAll(F Test) { return static_cast<int32>(std::erase_if(Items, Test)); }
    void RemoveAt(int32 Index) { Items.erase(Items.begin() + Checked(Index)); }
    void RemoveAtSwap(int32 Index) {
        Checked(Index);
        if (Index != Num() - 1) Items[Index] = std::move(Items.back());
        Items.pop_back();
    }
    int32 RemoveSingle(const T& Item) {
        const int32 Index = Find(Item);
        if (Index == INDEX_NONE) return 0;
        RemoveAt(Index);
        return 1;
    }
    T Pop() {
        T Item = std::move(Last());
        Items.pop_back();
        return Item;
    }
    void Push(const T& Item) { Add(Item); }
    T& Top() { return Last(); }
    void Empty(int32 Slack = 0) {
        Items.clear();
        Items.shrink_to_fit();
        Reserve(Slack);
    }
    void Reset() { Items.clear(); }
    void Reserve(int32 Count) { Items.reserve(static_cast<std::size_t>(Count)); }
    void SetNum(int32 Count) { Items.resize(static_cast<std::size_t>(Count)); }
    void Init(const T& Item, int32 Count) { Items.assign(static_cast<std::size_t>(Count), Item); }
    void Swap(int32 First, int32 Second) { std::swap((*this)[First], (*this)[Second]); }

    void Sort() { std::sort(Items.begin(), Items.end()); }
    template <typename F> void Sort(F Less) {
        // Like the engine: a list of pointers is compared through the objects.
        std::sort(Items.begin(), Items.end(), [&](const T& A, const T& B) {
            if constexpr (std::is_invocable_v<F, const T&, const T&>) return Less(A, B);
            else return Less(*A, *B);
        });
    }

    bool operator==(const TArray& Other) const { return Items == Other.Items; }

    template <typename TList, typename TItem> struct TIterator {
        TList* List;
        int32 Index;
        int32 Expected;
        TItem& operator*() const { return (*List)[Index]; }
        TIterator& operator++() { return ++Index, *this; }
        bool operator!=(const TIterator& Other) const {
            if (List->Num() != Expected)
                Model::Fail("Array has changed during ranged-for iteration!");
            return Index != Other.Index;
        }
    };
    auto begin() { return TIterator<TArray, T>{this, 0, Num()}; }
    auto end() { return TIterator<TArray, T>{this, Num(), Num()}; }
    auto begin() const { return TIterator<const TArray, const T>{this, 0, Num()}; }
    auto end() const { return TIterator<const TArray, const T>{this, Num(), Num()}; }

private:
    int32 Checked(int32 Index) const {
        if (!IsValidIndex(Index)) OutOfBounds(Index);
        return Index;
    }
    [[noreturn]] void OutOfBounds(int32 Index) const {
        Model::FailIndex(Index, Num());
    }

    std::vector<T> Items;
};

/** vector<bool> has no references, so the flags are kept as bytes. */
template <> class TArray<bool> : public TArray<uint8> {
    using TArray<uint8>::TArray;
};

template <typename K, typename V> struct TPair {
    K Key;
    V Value;
};

template <typename K, typename V> class TMap {
public:
    TMap() = default;
    TMap(std::initializer_list<TPair<K, V>> List) {
        for (const auto& Pair : List) Add(Pair.Key, Pair.Value);
    }
    V& Add(const K& Key, const V& Value = V()) {
        V& Place = FindOrAdd(Key);
        Place = Value;
        return Place;
    }
    V& Emplace(const K& Key, const V& Value) { return Add(Key, Value); }
    V& FindOrAdd(const K& Key) {
        if (V* Value = Find(Key)) return *Value;
        return Pairs.emplace_back(Key, V()).Value;
    }
    V* Find(const K& Key) {
        for (auto& Pair : Pairs)
            if (Pair.Key == Key) return &Pair.Value;
        return nullptr;
    }
    const V* Find(const K& Key) const { return const_cast<TMap*>(this)->Find(Key); }
    V FindRef(const K& Key) const {
        const V* Value = Find(Key);
        return Value ? *Value : V();
    }
    V& operator[](const K& Key) {
        V* Value = Find(Key);
        if (!Value) Model::Fail("Assertion failed: Pair != nullptr, the map has no such key");
        return *Value;
    }
    const V& operator[](const K& Key) const { return (*const_cast<TMap*>(this))[Key]; }
    bool Contains(const K& Key) const { return Find(Key) != nullptr; }
    int32 Remove(const K& Key) {
        return static_cast<int32>(std::erase_if(Pairs, [&](const auto& Pair) { return Pair.Key == Key; }));
    }
    int32 Num() const { return static_cast<int32>(Pairs.size()); }
    bool IsEmpty() const { return Pairs.empty(); }
    void Empty() { Pairs.clear(); }
    template <typename L> void GetKeys(L& Keys) const {
        for (const auto& Pair : Pairs) Keys.Add(Pair.Key);
    }
    template <typename F> void KeySort(F Less) {
        std::ranges::sort(Pairs, [&](const auto& A, const auto& B) { return Less(A.Key, B.Key); });
    }
    template <typename F> void ValueSort(F Less) {
        std::ranges::sort(Pairs, [&](const auto& A, const auto& B) { return Less(A.Value, B.Value); });
    }
    bool operator==(const TMap& Other) const = default;
    auto begin() { return Pairs.begin(); }
    auto end() { return Pairs.end(); }
    auto begin() const { return Pairs.begin(); }
    auto end() const { return Pairs.end(); }

private:
    // The engine does not promise any order; the model keeps the order of adding.
    std::vector<TPair<K, V>> Pairs;
};

template <typename T> class TSet {
public:
    TSet() = default;
    TSet(std::initializer_list<T> List) {
        for (const T& Item : List) Add(Item);
    }
    void Add(const T& Item) {
        if (!Contains(Item)) Items.push_back(Item);
    }
    bool Contains(const T& Item) const { return std::ranges::find(Items, Item) != Items.end(); }
    int32 Remove(const T& Item) { return static_cast<int32>(std::erase(Items, Item)); }
    int32 Num() const { return static_cast<int32>(Items.size()); }
    bool IsEmpty() const { return Items.empty(); }
    void Empty() { Items.clear(); }
    TSet Intersect(const TSet& Other) const {
        TSet Result;
        for (const T& Item : Items)
            if (Other.Contains(Item)) Result.Add(Item);
        return Result;
    }
    TSet Union(const TSet& Other) const {
        TSet Result = *this;
        for (const T& Item : Other.Items) Result.Add(Item);
        return Result;
    }
    auto begin() const { return Items.begin(); }
    auto end() const { return Items.end(); }

private:
    std::vector<T> Items;
};

template <typename T> class TOptional {
public:
    TOptional() = default;
    TOptional(const T& Item) : Item(Item) {}
    bool IsSet() const { return Item.has_value(); }
    explicit operator bool() const { return IsSet(); }
    const T& GetValue() const {
        if (!Item) Model::Fail("Assertion failed: IsSet(), the optional is empty");
        return *Item;
    }
    T Get(const T& Default) const { return Item.value_or(Default); }
    const T& operator*() const { return GetValue(); }
    void Reset() { Item.reset(); }

private:
    std::optional<T> Item;
};

template <typename T> using TFunction = std::function<T>;
template <typename T> using TUniquePtr = std::unique_ptr<T>;
template <typename T, typename... Args> TUniquePtr<T> MakeUnique(Args&&... Values) {
    return std::make_unique<T>(std::forward<Args>(Values)...);
}
template <typename T> std::remove_reference_t<T>&& MoveTemp(T&& Value) {
    return static_cast<std::remove_reference_t<T>&&>(Value);
}

// ---- Text ----

namespace ESearchCase {
enum Type { CaseSensitive, IgnoreCase };
}

class FString {
public:
    FString();
    FString(const TCHAR* Text);
    explicit FString(const char* Text);
    explicit FString(std::u16string Text);
    FString(const FString&);
    FString(FString&&) noexcept;
    FString& operator=(const FString&);
    FString& operator=(FString&&) noexcept;
    ~FString();

    template <typename... Types> static FString Printf(const TCHAR* Pattern, const Types&... Values) {
        return FromNarrow(Model::Format(Pattern, Values...));
    }
    static FString FromNarrow(const std::string& Text);
    static FString FromInt(int32 Number);
    static FString SanitizeFloat(double Number);
    static FString Join(const TArray<FString>& Parts, const TCHAR* Between);

    const TCHAR* operator*() const { return Text.c_str(); }
    TCHAR& operator[](int32 Index);
    int32 Len() const { return static_cast<int32>(Text.size()); }
    bool IsEmpty() const { return Text.empty(); }
    void Empty() { Text.clear(); }
    bool IsNumeric() const;

    FString& operator+=(const FString& Other);
    FString& operator+=(TCHAR Letter);
    FString& Append(const FString& Other) { return *this += Other; }
    void AppendInt(int32 Number) { *this += FromInt(Number); }
    friend FString operator+(FString A, const FString& B) { return A += B; }
    friend FString operator+(FString A, TCHAR Letter) { return A += Letter; }

    /** Like in the engine, == does not see the difference between small and capital letters. */
    bool operator==(const FString& Other) const { return Equals(Other, ESearchCase::IgnoreCase); }
    bool operator<(const FString& Other) const;
    bool Equals(const FString& Other, ESearchCase::Type Case = ESearchCase::CaseSensitive) const;

    int32 Find(const FString& Part) const;
    bool FindChar(TCHAR Letter, int32& Index) const;
    bool Contains(const FString& Part) const { return Find(Part) != INDEX_NONE; }
    bool StartsWith(const FString& Part) const { return Find(Part) == 0; }
    bool EndsWith(const FString& Part) const;
    FString Left(int32 Count) const;
    FString Right(int32 Count) const;
    FString Mid(int32 Start, int32 Count = INT32_MAX) const;
    FString ToUpper() const;
    FString ToLower() const;
    FString TrimStartAndEnd() const;
    FString Replace(const TCHAR* From, const TCHAR* To) const;
    bool Split(const FString& Separator, FString* Before, FString* After) const;
    int32 ParseIntoArray(TArray<FString>& Parts, const TCHAR* Separator, bool bCullEmpty = true) const;
    std::string ToNarrow() const { return Model::Narrow(Text); }

private:
    std::u16string Text;
};

struct FCString {
    static int32 Atoi(const TCHAR* Text);
    static float Atof(const TCHAR* Text);
};

FString LexToString(int32 Value);
FString LexToString(float Value);
FString LexToString(double Value);
FString LexToString(bool Value);

/** The text lives once in a table, the name keeps only its number: comparing two names compares two numbers. */
class FName {
public:
    FName() = default;
    FName(const TCHAR* Text);
    explicit FName(const FString& Text) : FName(*Text) {}
    FString ToString() const;
    bool IsNone() const { return Index == 0; }
    bool operator==(const FName& Other) const { return Index == Other.Index; }

private:
    int32 Index = 0;
};
inline const FName NAME_None;

/** Text for the player: a translator changes it, the code does not compare it. */
class FText {
public:
    FText() = default;
    static FText FromString(const FString& Text) { return FText(Text); }
    static FText FromName(const FName& Name) { return FText(Name.ToString()); }
    static FText AsCultureInvariant(const FString& Text) { return FText(Text); }
    static FText AsNumber(int32 Number);
    static FText AsNumber(float Number) { return FText(FString::SanitizeFloat(Number)); }
    static FText AsPercent(float Part);
    static FText GetEmpty() { return FText(); }
    template <typename... Types> static FText Format(const FText& Pattern, const Types&... Values) {
        return Fill(Pattern, {ToArgument(Values)...});
    }
    const FString& ToString() const { return Text; }
    bool IsEmpty() const { return Text.IsEmpty(); }
    bool EqualTo(const FText& Other) const { return Text.Equals(Other.Text); }

private:
    explicit FText(const FString& Text) : Text(Text) {}
    static FText Fill(const FText& Pattern, const TArray<FString>& Values);
    static FString ToArgument(const FText& Value) { return Value.Text; }
    static FString ToArgument(int32 Value) { return AsNumber(Value).Text; }
    static FString ToArgument(float Value) { return AsNumber(Value).Text; }
    FString Text;
};
#define LOCTEXT(Key, Text) FText::FromString(TEXT(Text))
#define NSLOCTEXT(Namespace, Key, Text) FText::FromString(TEXT(Text))
#define INVTEXT(Text) FText::FromString(TEXT(Text))
extern template class TArray<int32>;
extern template class TArray<float>;
extern template class TArray<FString>;

// ---- Log ----

namespace ELogVerbosity {
enum Type { NoLogging, Fatal, Error, Warning, Display, Log, Verbose, VeryVerbose, All = VeryVerbose };
}

struct FLogCategory {
    const char* Name;
    ELogVerbosity::Type Shown = ELogVerbosity::Log;
};
inline FLogCategory LogTemp{"LogTemp"};
#define DECLARE_LOG_CATEGORY_EXTERN(Name, Default, Compiled) extern FLogCategory Name
#define DEFINE_LOG_CATEGORY(Name) FLogCategory Name{#Name}
#define DEFINE_LOG_CATEGORY_STATIC(Name, Default, Compiled) static FLogCategory Name{#Name, ELogVerbosity::Default}

namespace Model {
void Log(const FLogCategory& Category, ELogVerbosity::Type Verbosity, const std::string& Message);
} // namespace Model
#define UE_LOG(Category, Verbosity, Pattern, ...)                                                                      \
    Model::Log(Category, ELogVerbosity::Verbosity, Model::Format(Pattern __VA_OPT__(, ) __VA_ARGS__))
#define UE_CLOG(Condition, Category, Verbosity, Pattern, ...)                                                          \
    do {                                                                                                               \
        if (Condition) UE_LOG(Category, Verbosity, Pattern __VA_OPT__(, ) __VA_ARGS__);                                \
    } while (false)

// ---- Math ----

struct FMath {
    template <typename T> static T Abs(T Value) { return Value < 0 ? -Value : Value; }
    template <typename T> static T Max(T A, T B) { return A < B ? B : A; }
    template <typename T> static T Min(T A, T B) { return B < A ? B : A; }
    template <typename T> static T Square(T Value) { return Value * Value; }
    template <typename T, typename L, typename H> static T Clamp(T Value, L Low, H High) {
        return Value < static_cast<T>(Low) ? static_cast<T>(Low) : Value > static_cast<T>(High) ? static_cast<T>(High) : Value;
    }
    template <typename T, typename A> static T Lerp(const T& From, const T& To, A Alpha) { return From + (To - From) * Alpha; }
    template <typename T> static T Sign(T Value) { return static_cast<T>(Value > 0 ? 1 : Value < 0 ? -1 : 0); }
    static double Sqrt(double Value) { return std::sqrt(Value); }
    static double Pow(double Value, double Power) { return std::pow(Value, Power); }
    static double Sin(double Value) { return std::sin(Value); }
    static double Cos(double Value) { return std::cos(Value); }
    static double Atan2(double Y, double X) { return std::atan2(Y, X); }
    static double Acos(double Value) { return std::acos(Value); }
    static double Fmod(double X, double Y) { return std::fmod(X, Y); }
    static double DegreesToRadians(double Value) { return Value * UE_PI / 180.0; }
    static double RadiansToDegrees(double Value) { return Value * 180.0 / UE_PI; }
    static int32 RoundToInt(double Value) { return static_cast<int32>(std::floor(Value + 0.5)); }
    static int32 FloorToInt(double Value) { return static_cast<int32>(std::floor(Value)); }
    static int32 CeilToInt(double Value) { return static_cast<int32>(std::ceil(Value)); }
    static bool IsNearlyZero(double Value, double Tolerance = UE_SMALL_NUMBER) { return std::abs(Value) <= Tolerance; }
    static bool IsNearlyEqual(double A, double B, double Tolerance = UE_SMALL_NUMBER) { return std::abs(A - B) <= Tolerance; }

    /** The model starts with the same number every time, so that a lesson has one answer. */
    static uint32 Random();
    static void RandInit(int32 Seed);
    static int32 RandRange(int32 Low, int32 High);
    static float FRand() { return static_cast<float>(Random() % 100000) / 100000.f; }
    static float FRandRange(float Low, float High) { return Low + (High - Low) * FRand(); }

    static float FInterpTo(float Current, float Target, float DeltaTime, float Speed) {
        return Speed <= 0 ? Target : Current + (Target - Current) * Clamp(DeltaTime * Speed, 0.f, 1.f);
    }
    static float FInterpConstantTo(float Current, float Target, float DeltaTime, float Speed) {
        return Current + Clamp(Target - Current, -Speed * DeltaTime, Speed * DeltaTime);
    }
};

struct FVector {
    double X = 0, Y = 0, Z = 0;
    static const FVector ZeroVector, OneVector, UpVector, ForwardVector, RightVector;

    FVector() = default;
    explicit FVector(double Value) : X(Value), Y(Value), Z(Value) {}
    FVector(double X, double Y, double Z) : X(X), Y(Y), Z(Z) {}

    FVector operator+(const FVector& B) const { return {X + B.X, Y + B.Y, Z + B.Z}; }
    FVector operator-(const FVector& B) const { return {X - B.X, Y - B.Y, Z - B.Z}; }
    FVector operator-() const { return {-X, -Y, -Z}; }
    FVector operator*(double S) const { return {X * S, Y * S, Z * S}; }
    FVector operator*(const FVector& B) const { return {X * B.X, Y * B.Y, Z * B.Z}; }
    FVector operator/(double S) const { return {X / S, Y / S, Z / S}; }
    friend FVector operator*(double S, const FVector& V) { return V * S; }
    FVector& operator+=(const FVector& B) { return *this = *this + B; }
    FVector& operator-=(const FVector& B) { return *this = *this - B; }
    FVector& operator*=(double S) { return *this = *this * S; }
    bool operator==(const FVector& B) const = default;

    double Size() const { return std::sqrt(SizeSquared()); }
    double Length() const { return Size(); }
    double SizeSquared() const { return X * X + Y * Y + Z * Z; }
    double Size2D() const { return std::sqrt(X * X + Y * Y); }
    FVector GetSafeNormal(double Tolerance = UE_SMALL_NUMBER) const {
        return SizeSquared() < Tolerance ? FVector() : *this / Size();
    }
    bool Normalize() { return SizeSquared() > UE_SMALL_NUMBER ? (*this = GetSafeNormal(), true) : false; }
    FVector GetClampedToMaxSize(double Limit) const { return Size() > Limit ? GetSafeNormal() * Limit : *this; }
    bool IsNearlyZero(double Tolerance = UE_KINDA_SMALL_NUMBER) const {
        return std::abs(X) <= Tolerance && std::abs(Y) <= Tolerance && std::abs(Z) <= Tolerance;
    }
    bool IsZero() const { return X == 0 && Y == 0 && Z == 0; }
    bool Equals(const FVector& B, double Tolerance = UE_KINDA_SMALL_NUMBER) const { return (*this - B).IsNearlyZero(Tolerance); }
    double operator|(const FVector& B) const { return Dot(B); }
    double Dot(const FVector& B) const { return X * B.X + Y * B.Y + Z * B.Z; }
    static double DotProduct(const FVector& A, const FVector& B) { return A.Dot(B); }
    static FVector CrossProduct(const FVector& A, const FVector& B) {
        return {A.Y * B.Z - A.Z * B.Y, A.Z * B.X - A.X * B.Z, A.X * B.Y - A.Y * B.X};
    }
    static double Dist(const FVector& A, const FVector& B) { return (A - B).Size(); }
    static double Distance(const FVector& A, const FVector& B) { return Dist(A, B); }
    static double DistSquared(const FVector& A, const FVector& B) { return (A - B).SizeSquared(); }
    static double Dist2D(const FVector& A, const FVector& B) { return (A - B).Size2D(); }
    FString ToString() const;
    struct FRotator Rotation() const;
};
inline const FVector FVector::ZeroVector{0, 0, 0}, FVector::OneVector{1, 1, 1}, FVector::UpVector{0, 0, 1},
    FVector::ForwardVector{1, 0, 0}, FVector::RightVector{0, 1, 0};

struct FVector2D {
    double X = 0, Y = 0;
    FVector2D() = default;
    FVector2D(double X, double Y) : X(X), Y(Y) {}
    FVector2D operator+(const FVector2D& B) const { return {X + B.X, Y + B.Y}; }
    FVector2D operator*(double S) const { return {X * S, Y * S}; }
    bool operator==(const FVector2D& B) const = default;
    double Size() const { return std::sqrt(X * X + Y * Y); }
    bool IsZero() const { return X == 0 && Y == 0; }
    FString ToString() const;
};

struct FRotator {
    double Pitch = 0, Yaw = 0, Roll = 0;
    static const FRotator ZeroRotator;
    FRotator() = default;
    FRotator(double Pitch, double Yaw, double Roll) : Pitch(Pitch), Yaw(Yaw), Roll(Roll) {}
    FRotator operator+(const FRotator& B) const { return {Pitch + B.Pitch, Yaw + B.Yaw, Roll + B.Roll}; }
    FRotator operator-(const FRotator& B) const { return {Pitch - B.Pitch, Yaw - B.Yaw, Roll - B.Roll}; }
    FRotator operator*(double S) const { return {Pitch * S, Yaw * S, Roll * S}; }
    FRotator& operator+=(const FRotator& B) { return *this = *this + B; }
    bool operator==(const FRotator& B) const = default;
    bool IsNearlyZero(double Tolerance = UE_KINDA_SMALL_NUMBER) const {
        return std::abs(Pitch) <= Tolerance && std::abs(Yaw) <= Tolerance && std::abs(Roll) <= Tolerance;
    }

    static double NormalizeAxis(double Angle);
    FRotator GetNormalized() const { return {NormalizeAxis(Pitch), NormalizeAxis(Yaw), NormalizeAxis(Roll)}; }

    /** Roll turns around X, pitch around Y, yaw around Z. The forward axis is X. */
    FVector RotateVector(const FVector& V) const;
    FVector UnrotateVector(const FVector& V) const;
    FVector Vector() const { return RotateVector({1, 0, 0}); }
    FString ToString() const;
};
inline const FRotator FRotator::ZeroRotator{0, 0, 0};

struct FTransform {
    FTransform() = default;
    explicit FTransform(const FVector& Location) : Location(Location) {}
    FTransform(const FRotator& Rotation, const FVector& Location, const FVector& Scale = FVector(1))
        : Location(Location), Rotation(Rotation), Scale(Scale) {}
    const FVector& GetLocation() const { return Location; }
    const FRotator& Rotator() const { return Rotation; }
    const FVector& GetScale3D() const { return Scale; }
    void SetLocation(const FVector& Value) { Location = Value; }
    FVector TransformPosition(const FVector& Point) const { return Location + Rotation.RotateVector(Point * Scale); }

private:
    FVector Location;
    FRotator Rotation;
    FVector Scale{1};
};

struct FLinearColor {
    float R = 0, G = 0, B = 0, A = 1;
    static const FLinearColor Red, Green, Blue, White;
};
inline const FLinearColor FLinearColor::Red{1, 0, 0}, FLinearColor::Green{0, 1, 0}, FLinearColor::Blue{0, 0, 1},
    FLinearColor::White{1, 1, 1};

struct FColor {
    uint8 R = 0, G = 0, B = 0, A = 255;
    static const FColor Red, Green, Blue, White, Yellow, Cyan, Orange;
};
inline const FColor FColor::Red{255, 0, 0}, FColor::Green{0, 255, 0}, FColor::Blue{0, 0, 255}, FColor::White{255, 255, 255},
    FColor::Yellow{255, 255, 0}, FColor::Cyan{0, 255, 255}, FColor::Orange{243, 156, 18};
