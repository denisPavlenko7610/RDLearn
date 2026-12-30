// Bodies of Core.h that are not templates. They are compiled once, so a program of a lesson builds faster.
#include "Core.h"

template class std::basic_string<char16_t>;

namespace Model {

std::string Narrow(std::u16string_view Text) {
    std::string Result;
    for (std::size_t Index = 0; Index < Text.size(); ++Index) {
        char32_t Code = Text[Index];
        if (Code >= 0xD800 && Code < 0xDC00 && Index + 1 < Text.size())
            Code = 0x10000 + ((Code - 0xD800) << 10) + (Text[++Index] - 0xDC00);
        if (Code < 0x80) Result += static_cast<char>(Code);
        else if (Code < 0x800) Result += {static_cast<char>(0xC0 | (Code >> 6)), static_cast<char>(0x80 | (Code & 63))};
        else if (Code < 0x10000)
            Result += {static_cast<char>(0xE0 | (Code >> 12)), static_cast<char>(0x80 | ((Code >> 6) & 63)),
                       static_cast<char>(0x80 | (Code & 63))};
        else
            Result += {static_cast<char>(0xF0 | (Code >> 18)), static_cast<char>(0x80 | ((Code >> 12) & 63)),
                       static_cast<char>(0x80 | ((Code >> 6) & 63)), static_cast<char>(0x80 | (Code & 63))};
    }
    return Result;
}

std::u16string Widen(std::string_view Text) {
    std::u16string Result;
    for (std::size_t Index = 0; Index < Text.size();) {
        const auto First = static_cast<unsigned char>(Text[Index++]);
        const int More = First < 0x80 ? 0 : First < 0xE0 ? 1 : First < 0xF0 ? 2 : 3;
        char32_t Code = More == 0 ? First : First & (0x3F >> More);
        for (int Left = More; Left > 0 && Index < Text.size(); --Left) Code = (Code << 6) | (Text[Index++] & 63);
        if (Code < 0x10000) Result += static_cast<char16_t>(Code);
        else {
            Result += static_cast<char16_t>(0xD800 + ((Code - 0x10000) >> 10));
            Result += static_cast<char16_t>(0xDC00 + ((Code - 0x10000) & 0x3FF));
        }
    }
    return Result;
}

void Print(const std::string& Line) {
    std::fputs(Line.c_str(), stdout);
    std::fputc('\n', stdout);
}

void Fail(const std::string& Message) {
    std::fflush(stdout);
    std::fprintf(stderr, "%s\n", Message.c_str());
    std::fflush(stderr);
    __builtin_trap();
}

char16_t ToLower(char16_t Letter) {
    if ((Letter >= u'A' && Letter <= u'Z') || (Letter >= u'А' && Letter <= u'Я')) return Letter + 32;
    return Letter == u'Ё' ? u'ё' : Letter;
}

char16_t ToUpper(char16_t Letter) {
    if ((Letter >= u'a' && Letter <= u'z') || (Letter >= u'а' && Letter <= u'я')) return Letter - 32;
    return Letter == u'ё' ? u'Ё' : Letter;
}

std::u16string LowerCase(std::u16string Text) {
    std::ranges::transform(Text, Text.begin(), ToLower);
    return Text;
}


std::string FormatValues(std::u16string_view Pattern, const std::vector<FFormatValue>& Values) {
    const std::string Format = Narrow(Pattern);
    std::string Result;
    std::size_t Used = 0;
    for (std::size_t Index = 0; Index < Format.size(); ++Index) {
        if (Format[Index] != '%') {
            Result += Format[Index];
            continue;
        }
        if (Format[Index + 1] == '%') {
            Result += '%';
            ++Index;
            continue;
        }
        std::string Item = "%";
        while (++Index < Format.size() && std::string("+-0 #.123456789").contains(Format[Index])) Item += Format[Index];
        while (Index < Format.size() && (Format[Index] == 'l' || Format[Index] == 'h')) ++Index;
        const char Letter = Index < Format.size() ? Format[Index] : '?';
        if (Used == Values.size()) Fail("Format has more % than values: " + Format);
        const FFormatValue& Value = Values[Used++];
        char Buffer[512];
        const bool WantsText = Letter == 's';
        const bool WantsReal = Letter == 'f' || Letter == 'g' || Letter == 'e';
        if (WantsText != (Value.Kind == FFormatValue::Text) || WantsReal != (Value.Kind == FFormatValue::Real))
            Fail(std::string("Format expects another type for %") + Letter + ": " + Format);
        if (WantsText) std::snprintf(Buffer, sizeof Buffer, (Item + "s").c_str(), Value.Letters.c_str());
        else if (WantsReal) std::snprintf(Buffer, sizeof Buffer, (Item + Letter).c_str(), Value.Fraction);
        else std::snprintf(Buffer, sizeof Buffer, (Item + "ll" + Letter).c_str(), Value.Number);
        Result += WantsText && Item == "%" ? Value.Letters : Buffer;
    }
    return Result;
}


FFormatValue::FFormatValue(long long Value) : Kind(Integer), Number(Value) {}
FFormatValue::FFormatValue(double Value) : Kind(Real), Fraction(Value) {}
FFormatValue::FFormatValue(const TCHAR* Value) : Kind(Text), Letters(Value ? Narrow(Value) : "(null)") {}
FFormatValue::FFormatValue(const FFormatValue&) = default;
FFormatValue::~FFormatValue() = default;

void Log(const FLogCategory& Category, ELogVerbosity::Type Verbosity, const std::string& Message) {
    if (Verbosity > Category.Shown) return;
    static const char* const Names[] = {"", "Fatal: ", "Error: ", "Warning: ", "Display: ", "", "Verbose: ", "VeryVerbose: "};
    Print(std::string(Category.Name) + ": " + Names[Verbosity] + Message);
    if (Verbosity == ELogVerbosity::Fatal) Fail("Fatal error: " + Message);
}

[[noreturn]] void FailCheck(const char* Expression, const char* File, int Line, const std::string& Message) {
    Fail(std::string("Assertion failed: ") + Expression + " [File:" + File + "] [Line: " + std::to_string(Line) + "]" +
         (Message.empty() ? "" : "\n" + Message));
}

bool ReportEnsure(const char* Expression, const char* File, int Line, const std::string& Message) {
    Print(std::string("Ensure condition failed: ") + Expression + " [File:" + File + "] [Line: " +
          std::to_string(Line) + "]" + (Message.empty() ? "" : " " + Message));
    return false;
}


[[noreturn]] void FailIndex(int32 Index, int32 Size) {
    Fail("Array index out of bounds: " + std::to_string(Index) + " into an array of size " + std::to_string(Size));
}

} // namespace Model
FString::FString() = default;
FString::FString(const TCHAR* Text) : Text(Text ? Text : u"") {}
FString::FString(const char* Text) : Text(Model::Widen(Text)) {}
FString::FString(std::u16string Text) : Text(std::move(Text)) {}
FString::FString(const FString&) = default;
FString::FString(FString&&) noexcept = default;
FString& FString::operator=(const FString&) = default;
FString& FString::operator=(FString&&) noexcept = default;
FString::~FString() = default;

FString FString::FromNarrow(const std::string& Text) { return FString(Model::Widen(Text)); }
FString FString::FromInt(int32 Number) { return FromNarrow(std::to_string(Number)); }
FString FString::SanitizeFloat(double Number) {
    char Buffer[64];
    std::snprintf(Buffer, sizeof Buffer, "%f", Number);
    std::string Digits = Buffer;
    while (Digits.ends_with('0') && !Digits.ends_with(".0")) Digits.pop_back();
    return FromNarrow(Digits);
}
FString FString::Join(const TArray<FString>& Parts, const TCHAR* Between) {
    FString Result;
    for (int32 Index = 0; Index < Parts.Num(); ++Index) {
        if (Index) Result += Between;
        Result += Parts[Index];
    }
    return Result;
}

TCHAR& FString::operator[](int32 Index) {
    if (Index < 0 || Index >= Len()) Model::FailIndex(Index, Len());
    return Text[static_cast<std::size_t>(Index)];
}
bool FString::IsNumeric() const {
    const auto IsPart = [](TCHAR Letter) { return (Letter >= u'0' && Letter <= u'9') || Letter == u'.' || Letter == u'-'; };
    return !Text.empty() && std::ranges::all_of(Text, IsPart);
}
FString& FString::operator+=(const FString& Other) {
    Text += Other.Text;
    return *this;
}
FString& FString::operator+=(TCHAR Letter) {
    Text += Letter;
    return *this;
}
bool FString::operator<(const FString& Other) const { return Model::LowerCase(Text) < Model::LowerCase(Other.Text); }
bool FString::Equals(const FString& Other, ESearchCase::Type Case) const {
    if (Case == ESearchCase::CaseSensitive) return Text == Other.Text;
    return Model::LowerCase(Text) == Model::LowerCase(Other.Text);
}

int32 FString::Find(const FString& Part) const {
    const auto Place = Model::LowerCase(Text).find(Model::LowerCase(Part.Text));
    return Place == std::u16string::npos ? INDEX_NONE : static_cast<int32>(Place);
}
bool FString::FindChar(TCHAR Letter, int32& Index) const {
    const auto Place = Text.find(Letter);
    Index = Place == std::u16string::npos ? INDEX_NONE : static_cast<int32>(Place);
    return Index != INDEX_NONE;
}
bool FString::EndsWith(const FString& Part) const { return Len() >= Part.Len() && Right(Part.Len()) == Part; }
FString FString::Left(int32 Count) const { return FString(Text.substr(0, static_cast<std::size_t>(std::max(Count, 0)))); }
FString FString::Right(int32 Count) const { return Mid(std::max(Len() - Count, 0)); }
FString FString::Mid(int32 Start, int32 Count) const {
    if (Start >= Len()) return FString();
    return FString(Text.substr(static_cast<std::size_t>(std::max(Start, 0)), static_cast<std::size_t>(std::max(Count, 0))));
}
FString FString::ToUpper() const {
    FString Result = *this;
    std::ranges::transform(Result.Text, Result.Text.begin(), Model::ToUpper);
    return Result;
}
FString FString::ToLower() const { return FString(Model::LowerCase(Text)); }
FString FString::TrimStartAndEnd() const {
    const auto First = Text.find_first_not_of(u" \t\n");
    if (First == std::u16string::npos) return FString();
    return FString(Text.substr(First, Text.find_last_not_of(u" \t\n") - First + 1));
}
FString FString::Replace(const TCHAR* From, const TCHAR* To) const {
    const std::u16string Old = From, New = To;
    std::u16string Result = Text;
    if (Old.empty()) return *this;
    for (auto Place = Result.find(Old); Place != std::u16string::npos; Place = Result.find(Old, Place + New.size()))
        Result.replace(Place, Old.size(), New);
    return FString(Result);
}
bool FString::Split(const FString& Separator, FString* Before, FString* After) const {
    const int32 Place = Find(Separator);
    if (Place == INDEX_NONE) return false;
    const FString Start = Left(Place), Rest = Mid(Place + Separator.Len());
    if (Before) *Before = Start;
    if (After) *After = Rest;
    return true;
}
int32 FString::ParseIntoArray(TArray<FString>& Parts, const TCHAR* Separator, bool bCullEmpty) const {
    Parts.Reset();
    FString Rest = *this, Part;
    while (Rest.Split(Separator, &Part, &Rest))
        if (!bCullEmpty || !Part.IsEmpty()) Parts.Add(Part);
    if (!bCullEmpty || !Rest.IsEmpty()) Parts.Add(Rest);
    return Parts.Num();
}

int32 FCString::Atoi(const TCHAR* Text) { return std::atoi(Model::Narrow(Text).c_str()); }
float FCString::Atof(const TCHAR* Text) { return static_cast<float>(std::atof(Model::Narrow(Text).c_str())); }

FString LexToString(int32 Value) { return FString::FromInt(Value); }
FString LexToString(float Value) { return FString::SanitizeFloat(Value); }
FString LexToString(double Value) { return FString::SanitizeFloat(Value); }
FString LexToString(bool Value) { return Value ? u"true" : u"false"; }

static std::vector<std::u16string>& NameTable() {
    static std::vector<std::u16string> Names{u"None"};
    return Names;
}
FName::FName(const TCHAR* Text) {
    auto& Names = NameTable();
    const auto Lower = Model::LowerCase(Text ? Text : u"");
    if (Lower.empty()) return;
    const auto Place = std::ranges::find_if(Names, [&](const auto& Name) { return Model::LowerCase(Name) == Lower; });
    Index = static_cast<int32>(Place - Names.begin());
    if (Place == Names.end()) Names.emplace_back(Text);
}
FString FName::ToString() const { return FString(NameTable()[static_cast<std::size_t>(Index)]); }

FText FText::AsNumber(int32 Number) {
    std::string Digits = std::to_string(std::abs(Number));
    for (int Place = static_cast<int>(Digits.size()) - 3; Place > 0; Place -= 3)
        Digits.insert(static_cast<std::size_t>(Place), " ");
    return FText(FString::FromNarrow((Number < 0 ? "-" : "") + Digits));
}
FText FText::AsPercent(float Part) { return FText(FString::Printf(u"%d%%", FMath::RoundToInt(Part * 100))); }
FText FText::Fill(const FText& Pattern, const TArray<FString>& Values) {
    FString Result = Pattern.Text;
    for (int32 Index = 0; Index < Values.Num(); ++Index)
        Result = Result.Replace(*FString::Printf(u"{%d}", Index), *Values[Index]);
    return FText(Result);
}

template class TArray<int32>;
template class TArray<float>;
template class TArray<FString>;

static uint32 RandomState = 2026;
void FMath::RandInit(int32 Seed) { RandomState = static_cast<uint32>(Seed); }
uint32 FMath::Random() {
    RandomState = RandomState * 1664525u + 1013904223u;
    return RandomState >> 8;
}
int32 FMath::RandRange(int32 Low, int32 High) {
    return Low + static_cast<int32>(Random() % static_cast<unsigned>(High - Low + 1));
}

FString FVector::ToString() const { return FString::Printf(u"X=%3.3f Y=%3.3f Z=%3.3f", X + 0.0, Y + 0.0, Z + 0.0); }
FString FVector2D::ToString() const { return FString::Printf(u"X=%3.3f Y=%3.3f", X, Y); }
FString FRotator::ToString() const { return FString::Printf(u"P=%f Y=%f R=%f", Pitch, Yaw, Roll); }

static constexpr double Degree = 3.14159265358979323846 / 180;
// Quarter turns give round numbers, not 6.1e-17.
static double RoundTiny(double Value) { return std::abs(Value) < 1e-15 ? 0 : Value; }
FVector FRotator::RotateVector(const FVector& V) const {
    const double CP = RoundTiny(std::cos(Pitch * Degree)), SP = RoundTiny(std::sin(Pitch * Degree));
    const double CY = RoundTiny(std::cos(Yaw * Degree)), SY = RoundTiny(std::sin(Yaw * Degree));
    const double CR = RoundTiny(std::cos(Roll * Degree)), SR = RoundTiny(std::sin(Roll * Degree));
    const FVector AxisX(CP * CY, CP * SY, SP);
    const FVector AxisY(SR * SP * CY - CR * SY, SR * SP * SY + CR * CY, -SR * CP);
    const FVector AxisZ(-(CR * SP * CY + SR * SY), CY * SR - CR * SP * SY, CR * CP);
    return AxisX * V.X + AxisY * V.Y + AxisZ * V.Z;
}
FVector FRotator::UnrotateVector(const FVector& V) const {
    return {V.Dot(RotateVector({1, 0, 0})), V.Dot(RotateVector({0, 1, 0})), V.Dot(RotateVector({0, 0, 1}))};
}
double FRotator::NormalizeAxis(double Angle) {
    Angle = std::fmod(Angle, 360.0);
    return Angle > 180 ? Angle - 360 : Angle <= -180 ? Angle + 360 : Angle;
}
FRotator FVector::Rotation() const { return {std::atan2(Z, Size2D()) / Degree, std::atan2(Y, X) / Degree, 0}; }
