#include "Object.h"
#include "Model.h"

#include <unordered_map>

namespace {
struct FObjects {
    std::vector<UObject*> All;
    std::unordered_map<uint32, UObject*> ById;
    std::map<std::string, int32> NextNumber;
    std::vector<UClass* (*)()> LearnerClasses;
    std::vector<UClass*> Classes;
    uint32 LastId = 0;

    // What the constructor of the object under construction may ask for.
    struct FInit {
        UClass* Class = nullptr;
        UObject* Outer = nullptr;
        FString Name;
        UObject* Object = nullptr;
    };
    std::vector<FInit> Inits;
};
FObjects& Objects() {
    static FObjects State;
    return State;
}

double ParseNumber(const FString& Text, bool& bIsNumber) {
    const std::string Digits = Text.TrimStartAndEnd().ToNarrow();
    char* End = nullptr;
    const double Value = std::strtod(Digits.c_str(), &End);
    bIsNumber = !Digits.empty() && *End == '\0';
    return Value;
}
} // namespace

UClass::UClass(const TCHAR* CodeName, UClass* Super, UObject* (*Construct)(), void (*Describe)(UClass&))
    : Name(CodeName + 1), Super(Super), Construct(Construct) {
    Objects().Classes.push_back(this);
    if (Describe) Describe(*this);
}
bool UClass::IsChildOf(const UClass* Other) const {
    for (const UClass* Class = this; Class; Class = Class->Super)
        if (Class == Other) return true;
    return false;
}
UObject* UClass::GetDefaultObject() {
    if (!Default) {
        Default = Model::CreateObject(this, nullptr, FName(FString(u"Default__") + Name));
        if (Default) Default->AddToRoot();
    }
    return Default;
}
const FProperty* UClass::FindProperty(const FName& PropertyName) const {
    for (const UClass* Class = this; Class; Class = Class->Super)
        for (const FProperty& Property : Class->Properties)
            if (Property.Name == PropertyName) return &Property;
    return nullptr;
}
bool UClass::HasFunction(const FName& Function) const {
    for (const UClass* Class = this; Class; Class = Class->Super)
        if (std::ranges::find(Class->Functions, Function) != Class->Functions.end()) return true;
    return false;
}
FClassRegistration::FClassRegistration(UClass* (*StaticClass)()) { Objects().LearnerClasses.push_back(StaticClass); }

UClass* UObject::StaticClass() {
    static UClass Class(u"UObject", nullptr, &ConstructObject<UObject>);
    return &Class;
}
ENGINE_CLASS_BODY(UInterface)

UObject::UObject() {
    auto& State = Objects();
    if (State.Inits.empty() || State.Inits.back().Object)
        Model::Fail("Objects of the engine are created by NewObject, SpawnActor or CreateDefaultSubobject, not by new");
    auto& Init = State.Inits.back();
    Init.Object = this;
    Name = Init.Name;
    Outer = Init.Outer;
    Id = ++State.LastId;
    State.All.push_back(this);
    State.ById[Id] = this;
}
UObject::~UObject() = default;
UWorld* UObject::GetWorld() const { return Outer ? Outer->GetWorld() : nullptr; }
void UObject::AddReferencedObjects(FReferenceCollector& Collector) const {
    for (const UObject* Part : Parts) Collector.Add(Part);
}
UObject* UObject::CreatePart(UClass* Class, const FName& PartName) {
    const auto& Inits = Objects().Inits;
    if (Inits.empty() || Inits.back().Object != this)
        Model::Fail("No object initializer found during construction: CreateDefaultSubobject works only in a constructor");
    UObject* Part = Model::CreateObject(Class, this, PartName);
    Parts.push_back(Part);
    return Part;
}

UObject* Model::CreateObject(UClass* Class, UObject* Outer, const FName& Name) {
    auto& State = Objects();
    FString Text = Name.ToString();
    if (Name.IsNone())
        Text = FString::Printf(u"%s_%d", *Class->Name, State.NextNumber[Class->Name.ToNarrow()]++);
    State.Inits.push_back({Class, Outer, Text, nullptr});
    UObject* Object = Class->Construct();
    State.Inits.pop_back();
    if (!Object) {
        Print("LogClass: Warning: " + Class->Name.ToNarrow() + " is abstract, the object is not created");
        return nullptr;
    }
    std::vector<const UClass*> Line;
    for (const UClass* Item = Class; Item; Item = Item->Super) Line.insert(Line.begin(), Item);
    for (const UClass* Item : Line)
        for (const auto& [Property, Value] : Item->Changes) Property->Write(*Object, Value);
    return Object;
}
UObject* Model::FindLive(uint32 Id) {
    const auto& Known = Objects().ById;
    const auto Place = Known.find(Id);
    return Place == Known.end() ? nullptr : Place->second;
}
int32 Model::CountObjects() {
    return static_cast<int32>(std::ranges::count_if(Objects().All, [](const UObject* Object) { return !Object->Name.StartsWith(u"Default__"); }));
}
UClass* Model::FindClass(const FString& Name) {
    for (UClass* Class : Objects().Classes)
        if (Class->Name == Name || Class->Name == Name.Mid(1)) return Class;
    return nullptr;
}
bool Model::CallBlueprint(UObject* Object, const TCHAR* Function) {
    const std::string Name = Narrow(Function);
    for (UClass* Class = Object->GetClass(); Class; Class = Class->Super) {
        const auto Place = Class->Blueprint.find(Name);
        if (Place == Class->Blueprint.end()) continue;
        Place->second(Object);
        return true;
    }
    return false;
}

static FName FunctionName(const TCHAR* Written) {
    const FString Text = Written;
    FString Name;
    return FName(Text.Split(u"::", nullptr, &Name) ? Name.TrimStartAndEnd() : Text);
}
bool Model::FBinding::IsAlive() const { return !ObjectId || IsValid(FindLive(ObjectId)); }
FDelegateHandle Model::FBindings::Bind(const UObject* Object, const FName& Function, FHandler* Handler) {
    FDelegateHandle Handle;
    Handle.Number = ++LastHandle;
    Items.push_back({Handle.Number, Object ? Object->Id : 0, Function, std::shared_ptr<FHandler>(Handler)});
    return Handle;
}
bool Model::FBindings::BindByName(UObject* Object, const TCHAR* Written, FHandler* Handler) {
    const FName Name = FunctionName(Written);
    const bool bIsKnown = Object && Object->GetClass()->HasFunction(Name);
    const bool bIsTwice = bIsKnown && std::ranges::any_of(Items, [&](const FBinding& Item) { return Item.ObjectId == Object->Id && Item.Function == Name; });
    if (bIsKnown && !bIsTwice) return Bind(Object, Name, Handler).IsValid();
    delete Handler;
    Print("LogScript: Warning: Unable to bind delegate to '" + Name.ToString().ToNarrow() + "' " +
          (bIsTwice ? "(it is already bound)" : "(function might not be marked as a UFUNCTION or object may be pending kill)"));
    return false;
}
void Model::FBindings::UnbindByName(const UObject* Object, const TCHAR* Written) {
    const FName Name = FunctionName(Written);
    std::erase_if(Items, [&](const FBinding& Item) { return Item.ObjectId == Object->Id && Item.Function == Name; });
}
bool Model::FBindings::Remove(const FDelegateHandle& Handle) {
    return std::erase_if(Items, [&](const FBinding& Item) { return Item.Handle == Handle.Number; }) > 0;
}
int32 Model::FBindings::RemoveAll(const UObject* Object) {
    return static_cast<int32>(std::erase_if(Items, [&](const FBinding& Item) { return Item.ObjectId == Object->Id; }));
}
void Model::FailInterfaceCall(const char* Function) {
    Fail(std::string("Do not directly call Event functions in Interfaces. Call Execute_") + Function + " instead.");
}
void Model::RegisterClasses() {
    for (const auto StaticClass : Objects().LearnerClasses) StaticClass();
    for (const auto StaticClass : Objects().LearnerClasses)
        if (!StaticClass()->IsChildOf(UInterface::StaticClass())) StaticClass()->GetDefaultObject();
    Objects().NextNumber.clear();
}
void Model::FreeMemory() {
    auto& State = Objects();
    for (UObject* Object : State.All) delete Object;
    State = {};
}

void CollectGarbage(int32, bool) {
    auto& State = Objects();
    std::set<const UObject*> Alive;
    const std::set<const UObject*> Known(State.All.begin(), State.All.end());
    FReferenceCollector Collector;
    for (const UObject* Object : State.All)
        if (Object->bIsRoot) Collector.Add(Object);
    while (!Collector.Found.empty()) {
        const UObject* Object = Collector.Found.back();
        Collector.Found.pop_back();
        // A pointer to a removed object can stay in a property; only known objects are followed.
        if (!Known.contains(Object) || Alive.contains(Object)) continue;
        Alive.insert(Object);
        Object->AddReferencedObjects(Collector);
    }
    std::vector<UObject*> Garbage;
    std::ranges::copy_if(State.All, std::back_inserter(Garbage), [&](UObject* Object) { return !Alive.contains(Object); });
    for (UObject* Object : Garbage) Object->BeginDestroy();
    for (UObject* Object : Garbage) {
        std::erase(State.All, Object);
        State.ById.erase(Object->Id);
        delete Object;
    }
}

namespace Model {
FString ToText(int32 Value) { return FString::FromInt(Value); }
FString ToText(int64 Value) { return FString::Printf(u"%lld", Value); }
FString ToText(uint8 Value) { return FString::FromInt(Value); }
FString ToText(float Value) { return FString::SanitizeFloat(Value); }
FString ToText(double Value) { return FString::SanitizeFloat(Value); }
FString ToText(bool Value) { return Value ? u"True" : u"False"; }
FString ToText(const FString& Value) { return Value; }
FString ToText(const FName& Value) { return Value.ToString(); }
FString ToText(const FText& Value) { return Value.ToString(); }
FString ToText(const FVector& Value) { return Value.ToString(); }
FString ToText(const FVector2D& Value) { return Value.ToString(); }
FString ToText(const FRotator& Value) { return Value.ToString(); }
FString ToText(const UObject* Value) { return Value ? Value->Name : FString(u"None"); }

bool FromText(const FString& Text, double& Value) {
    bool bIsNumber = false;
    const double Number = ParseNumber(Text, bIsNumber);
    if (bIsNumber) Value = Number;
    return bIsNumber;
}
bool FromText(const FString& Text, float& Value) {
    double Number = 0;
    if (!FromText(Text, Number)) return false;
    Value = static_cast<float>(Number);
    return true;
}
bool FromText(const FString& Text, int32& Value) {
    double Number = 0;
    if (!FromText(Text, Number)) return false;
    Value = static_cast<int32>(Number);
    return true;
}
bool FromText(const FString& Text, bool& Value) {
    Value = Text == u"True";
    return Value || Text == u"False";
}
bool FromText(const FString& Text, FString& Value) {
    Value = Text;
    return true;
}
bool FromText(const FString& Text, FName& Value) {
    Value = FName(Text);
    return true;
}
bool FromText(const FString& Text, FText& Value) {
    Value = FText::FromString(Text);
    return true;
}
bool FromText(const FString& Text, FVector& Value) {
    TArray<FString> Parts;
    if (Text.ParseIntoArray(Parts, u",") != 3) return false;
    return FromText(Parts[0], Value.X) && FromText(Parts[1], Value.Y) && FromText(Parts[2], Value.Z);
}
} // namespace Model
