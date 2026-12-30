// UObject and what the engine knows about it: classes, properties, references and events.
#pragma once
#include "Core.h"

class AActor;
class UClass;
class UObject;
class UWorld;
template <typename T> class TObjectPtr;
template <typename T> class TWeakObjectPtr;
template <typename T> class TSubclassOf;

// The header tool reads these marks and writes the code that GENERATED_BODY() turns into.
#define UCLASS(...)
#define USTRUCT(...)
#define UENUM(...)
#define UINTERFACE(...)
#define UPROPERTY(...)
#define UFUNCTION(...)
#define UPARAM(...)
#define UMETA(...)
#define GENERATED_BODY(...) UE_JOIN(CURRENT_FILE_ID, UE_JOIN(_, UE_JOIN(__LINE__, _GENERATED_BODY)))
#define GENERATED_UCLASS_BODY(...) GENERATED_BODY()
#define GENERATED_USTRUCT_BODY(...) GENERATED_BODY()

template <typename T> const TCHAR* ModelEnumName(T Value);

struct UEnum {
    template <typename T> static FString GetValueAsString(T Value) { return ModelEnumName(Value); }
};

/** Collects the objects that a UPROPERTY holds: the rest is garbage. */
class FReferenceCollector {
public:
    std::vector<const UObject*> Found;

    void Add(const UObject* Object) { Found.push_back(Object); }
    template <typename T> void Add(const TObjectPtr<T>& Object) { Add(static_cast<const UObject*>(Object.Get())); }
    template <typename T> void Add(const TArray<T>& Items) {
        for (const T& Item : Items) Add(Item);
    }
    template <typename T> void Add(const TSet<T>& Items) {
        for (const T& Item : Items) Add(Item);
    }
    template <typename K, typename V> void Add(const TMap<K, V>& Pairs) {
        for (const auto& Pair : Pairs) Add(Pair.Key), Add(Pair.Value);
    }
    template <typename T> void Add(const T& Value) {
        if constexpr (std::is_convertible_v<T, const UObject*>) Found.push_back(Value);
        else if constexpr (requires { Value.AddReferencedObjects(*this); }) Value.AddReferencedObjects(*this);
    }
};

enum class EPropertyPanel : uint8 { Hidden, Visible, Editable };

struct FProperty {
    FName Name;
    const TCHAR* Category;
    EPropertyPanel Panel;
    bool bIsTransient;
    FString (*Read)(const UObject&);
    bool (*Write)(UObject&, const FString&);
    void (*Copy)(const UObject& From, UObject& To);
};

class UClass {
public:
    UClass(const TCHAR* CodeName, UClass* Super, UObject* (*Construct)(), void (*Describe)(UClass&) = nullptr);

    FString GetName() const { return Name; }
    UClass* GetSuperClass() const { return Super; }
    bool IsChildOf(const UClass* Other) const;
    template <typename T> T* GetDefaultObject() { return static_cast<T*>(GetDefaultObject()); }
    UObject* GetDefaultObject();

    const FProperty* FindProperty(const FName& PropertyName) const;
    bool HasFunction(const FName& Function) const;
    void AddProperty(const FProperty& Property) { Properties.push_back(Property); }
    void AddFunction(const TCHAR* Function) { Functions.emplace_back(Function); }

    using FBlueprintCode = std::function<void(UObject*)>;
    struct FChange {
        const FProperty* Property;
        FString Value;
    };
    FString Name;
    UClass* Super;
    UObject* (*Construct)();
    std::vector<FProperty> Properties;
    std::vector<FName> Functions;
    std::map<std::string, FBlueprintCode> Blueprint;
    /** What a designer changed in the defaults of the class. */
    std::vector<FChange> Changes;

private:
    UObject* Default = nullptr;
};

/** The learner's classes stand here before the level starts. */
struct FClassRegistration {
    explicit FClassRegistration(UClass* (*StaticClass)());
};

template <typename T> UObject* ConstructObject() {
    if constexpr (std::is_abstract_v<T> || !std::is_default_constructible_v<T>) return nullptr;
    else return new T;
}

#define ENGINE_CLASS(Type, Base)                                                                                       \
public:                                                                                                                \
    using Super = Base;                                                                                                \
    using ThisClass = Type;                                                                                            \
    static UClass* StaticClass();                                                                                      \
    UClass* GetClass() const override { return StaticClass(); }

class UObject {
public:
    using ThisClass = UObject;
    UObject();
    virtual ~UObject();
    UObject(const UObject&) = delete;
    UObject& operator=(const UObject&) = delete;

    static UClass* StaticClass();
    virtual UClass* GetClass() const { return StaticClass(); }
    FString GetName() const { return Name; }
    FName GetFName() const { return FName(Name); }
    UObject* GetOuter() const { return Outer; }
    virtual UWorld* GetWorld() const;
    bool IsA(const UClass* Class) const { return GetClass()->IsChildOf(Class); }
    template <typename T> bool IsA() const { return IsA(T::StaticClass()); }
    template <typename T> bool Implements() const { return T::IsImplementedBy(this); }

    /** Only in a constructor: the part is made together with the object. */
    template <typename T> T* CreateDefaultSubobject(const FName& PartName) {
        return static_cast<T*>(CreatePart(T::StaticClass(), PartName));
    }
    void AddToRoot() { bIsRoot = true; }
    void RemoveFromRoot() { bIsRoot = false; }
    void MarkAsGarbage() { bIsGarbage = true; }

    virtual void AddReferencedObjects(FReferenceCollector& Collector) const;
    virtual void BeginDestroy() {}

    FString Name;
    UObject* Outer = nullptr;
    uint32 Id = 0;
    bool bIsGarbage = false;
    bool bIsRoot = false;
    std::vector<UObject*> Parts;

protected:
    UObject* CreatePart(UClass* Class, const FName& PartName);
};

namespace Model {
UObject* CreateObject(UClass* Class, UObject* Outer, const FName& Name = NAME_None);
UObject* FindLive(uint32 Id);
int32 CountObjects();
/** Calls the Blueprint version of an event, if the level has given one. */
bool CallBlueprint(UObject* Object, const TCHAR* Function);
UClass* FindClass(const FString& Name);
[[noreturn]] void FailInterfaceCall(const char* Function);
} // namespace Model

inline bool IsValid(const UObject* Object) { return Object && !Object->bIsGarbage; }

/** A pointer for UPROPERTY fields. */
template <typename T> class TObjectPtr {
public:
    TObjectPtr() = default;
    TObjectPtr(std::nullptr_t) {}
    TObjectPtr(T* Object) : Object(Object) {}
    template <typename U>
        requires std::is_convertible_v<U*, T*>
    TObjectPtr(const TObjectPtr<U>& Other) : Object(Other.Get()) {}
    T* Get() const { return Object; }
    T* operator->() const { return Object; }
    T& operator*() const { return *Object; }
    operator T*() const { return Object; }

private:
    T* Object = nullptr;
};
template <typename T> bool IsValid(const TObjectPtr<T>& Object) { return IsValid(static_cast<const UObject*>(Object.Get())); }

/** Does not keep the object: becomes empty when the object is gone. */
template <typename T> class TWeakObjectPtr {
public:
    TWeakObjectPtr() = default;
    TWeakObjectPtr(const T* Object) : Id(Object ? Object->Id : 0) {}
    TWeakObjectPtr(const TObjectPtr<T>& Object) : TWeakObjectPtr(Object.Get()) {}
    T* Get() const {
        UObject* Object = Model::FindLive(Id);
        return Object && !Object->bIsGarbage ? static_cast<T*>(Object) : nullptr;
    }
    bool IsValid() const { return Get() != nullptr; }
    void Reset() { Id = 0; }
    T* operator->() const { return Get(); }
    explicit operator bool() const { return IsValid(); }
    bool operator==(const TWeakObjectPtr& Other) const { return Id == Other.Id; }

private:
    uint32 Id = 0;
};

/** A choice of class: only T and its children fit. */
template <typename T> class TSubclassOf {
public:
    TSubclassOf() = default;
    TSubclassOf(UClass* Class) : Class(Class && Class->IsChildOf(T::StaticClass()) ? Class : nullptr) {}
    template <typename U>
        requires std::is_base_of_v<T, U>
    TSubclassOf(const TSubclassOf<U>& Other) : Class(Other.Get()) {}
    UClass* Get() const { return Class; }
    operator UClass*() const { return Class; }
    UClass* operator->() const { return Class; }
    T* GetDefaultObject() const { return Class ? Class->template GetDefaultObject<T>() : nullptr; }

private:
    UClass* Class = nullptr;
};

template <typename T, typename U> T* Cast(U* Object) { return dynamic_cast<T*>(Object); }
template <typename T, typename U> const T* Cast(const U* Object) { return dynamic_cast<const T*>(Object); }
template <typename T, typename U> T* Cast(const TObjectPtr<U>& Object) { return dynamic_cast<T*>(Object.Get()); }
template <typename T, typename U> T* CastChecked(U* Object) {
    T* Result = Cast<T>(Object);
    if (!Result) Model::Fail("Cast of nullptr or of another class failed");
    return Result;
}

template <typename T> T* NewObject(UObject* Outer = nullptr, UClass* Class = nullptr, const FName& Name = NAME_None) {
    static_assert(!std::is_base_of_v<AActor, T>, "an actor is created by World->SpawnActor");
    return static_cast<T*>(Model::CreateObject(Class ? Class : T::StaticClass(), Outer, Name));
}
inline UObject* GetTransientPackage() { return nullptr; }
template <typename T> const T* GetDefault() { return T::StaticClass()->template GetDefaultObject<T>(); }
template <typename T> T* GetMutableDefault() { return T::StaticClass()->template GetDefaultObject<T>(); }

#define GARBAGE_COLLECTION_KEEPFLAGS 0
/** Removes the objects that nobody holds through a UPROPERTY. */
void CollectGarbage(int32 KeepFlags = 0, bool bFull = true);

// ---- Text of a property ----

namespace Model {
FString ToText(int32 Value);
FString ToText(int64 Value);
FString ToText(uint8 Value);
FString ToText(float Value);
FString ToText(double Value);
FString ToText(bool Value);
FString ToText(const FString& Value);
FString ToText(const FName& Value);
FString ToText(const FText& Value);
FString ToText(const FVector& Value);
FString ToText(const FVector2D& Value);
FString ToText(const FRotator& Value);
FString ToText(const UObject* Value);
template <typename T> FString ToText(const TSubclassOf<T>& Value) { return Value.Get() ? Value->GetName() : FString(u"None"); }
template <typename T> FString ReadProperty(const T& Value) {
    if constexpr (std::is_enum_v<T>) {
        FString Whole = ModelEnumName(Value), Short;
        return Whole.Split(u"::", nullptr, &Short) ? Short : Whole;
    } else if constexpr (requires { static_cast<const UObject*>(Value); }) return ToText(static_cast<const UObject*>(Value));
    else if constexpr (requires { ToText(Value); }) return ToText(Value);
    else return u"...";
}
template <typename T> FString ReadProperty(const TArray<T>& Value) {
    FString Result = u"(";
    for (int32 Index = 0; Index < Value.Num(); ++Index) Result += FString(Index ? u", " : u"") + ReadProperty(Value[Index]);
    return Result + u")";
}

bool FromText(const FString& Text, int32& Value);
bool FromText(const FString& Text, float& Value);
bool FromText(const FString& Text, double& Value);
bool FromText(const FString& Text, bool& Value);
bool FromText(const FString& Text, FString& Value);
bool FromText(const FString& Text, FName& Value);
bool FromText(const FString& Text, FText& Value);
bool FromText(const FString& Text, FVector& Value);
template <typename T> bool FromText(const FString& Text, TSubclassOf<T>& Value) {
    Value = FindClass(Text);
    return Value.Get() != nullptr;
}
template <typename T> bool WriteProperty(const FString& Text, T& Value) {
    if constexpr (std::is_enum_v<T>) {
        for (int32 Index = 0; Index < 256; ++Index)
            if (ReadProperty(static_cast<T>(Index)) == Text) return Value = static_cast<T>(Index), true;
        return false;
    } else if constexpr (requires { FromText(Text, Value); }) return FromText(Text, Value);
    else return false;
}
} // namespace Model

// ---- Events ----

class FDelegateHandle {
public:
    bool IsValid() const { return Number != 0; }
    void Reset() { Number = 0; }
    int32 Number = 0;
};

namespace Model {
/** The list of handlers does not depend on their parameters, so it is compiled once. */
struct FHandler {
    virtual ~FHandler() = default;
};
struct FBinding {
    int32 Handle;
    uint32 ObjectId;
    FName Function;
    std::shared_ptr<FHandler> Handler;
    bool IsAlive() const;
};
class FBindings {
public:
    FDelegateHandle Bind(const UObject* Object, const FName& Function, FHandler* Handler);
    bool BindByName(UObject* Object, const TCHAR* Written, FHandler* Handler);
    void UnbindByName(const UObject* Object, const TCHAR* Written);
    bool Remove(const FDelegateHandle& Handle);
    int32 RemoveAll(const UObject* Object);
    std::vector<FBinding> Items;

private:
    int32 LastHandle = 0;
};
template <typename... Args> struct THandler : FHandler {
    virtual void Call(Args... Values) = 0;
};
template <typename T, typename F, typename... Args> struct TMethod : THandler<Args...> {
    TMethod(T* Object, F Function) : Object(Object), Function(Function) {}
    void Call(Args... Values) override { (Object->*Function)(Values...); }
    T* Object;
    F Function;
};
template <typename F, typename... Args> struct TCode : THandler<Args...> {
    explicit TCode(F Function) : Function(Function) {}
    void Call(Args... Values) override { Function(Values...); }
    F Function;
};
} // namespace Model

template <typename... Args> class TMulticastDelegate {
public:
    template <typename T, typename F> FDelegateHandle AddUObject(T* Object, F Function) {
        return Bindings.Bind(Object, NAME_None, new Model::TMethod<T, F, Args...>(Object, Function));
    }
    template <typename F> FDelegateHandle AddLambda(F Function) { return AddWeakLambda<UObject>(nullptr, Function); }
    template <typename T, typename F> FDelegateHandle AddWeakLambda(T* Object, F Function) {
        return Bindings.Bind(Object, NAME_None, new Model::TCode<F, Args...>(Function));
    }
    FDelegateHandle AddStatic(void (*Function)(Args...)) { return AddLambda(Function); }
    bool Remove(const FDelegateHandle& Handle) { return Bindings.Remove(Handle); }
    int32 RemoveAll(const UObject* Object) { return Bindings.RemoveAll(Object); }
    void Clear() { Bindings.Items.clear(); }
    bool IsBound() const { return !Bindings.Items.empty(); }
    void Broadcast(Args... Values) const {
        // A handler can remove itself, so the list is copied first.
        const auto Copy = Bindings.Items;
        for (const auto& Item : Copy)
            if (Item.IsAlive()) static_cast<Model::THandler<Args...>*>(Item.Handler.get())->Call(Values...);
    }

protected:
    Model::FBindings Bindings;
};

/** Its handlers are found by name, so each of them needs UFUNCTION(). */
template <typename... Args> class TDynamicMulticastDelegate : public TMulticastDelegate<Args...> {
public:
    template <typename T, typename F> void BindByName(T* Object, F Function, const TCHAR* Written) {
        this->Bindings.BindByName(Object, Written, new Model::TMethod<T, F, Args...>(Object, Function));
    }
    template <typename T, typename F> void UnbindByName(T* Object, F, const TCHAR* Written) {
        this->Bindings.UnbindByName(Object, Written);
    }
};
#define AddDynamic(Object, Function) BindByName(Object, Function, TEXT_OF(Function))
#define AddUniqueDynamic(Object, Function) BindByName(Object, Function, TEXT_OF(Function))
#define RemoveDynamic(Object, Function) UnbindByName(Object, Function, TEXT_OF(Function))

template <typename R, typename... Args> class TDelegate {
public:
    /** The extra values are remembered and go to the function after the values of the call. */
    template <typename T, typename F, typename... Extra> void BindUObject(T* Object, F Function, Extra... More) {
        Id = Object->Id;
        Call = [=](Args... Values) { return (Object->*Function)(Values..., More...); };
    }
    template <typename F> void BindLambda(F Function) {
        Id = 0;
        Call = Function;
    }
    template <typename F> void BindWeakLambda(const UObject* Object, F Function) {
        Id = Object->Id;
        Call = Function;
    }
    template <typename T, typename F, typename... Extra> static TDelegate CreateUObject(T* Object, F Function, Extra... More) {
        TDelegate Result;
        Result.BindUObject(Object, Function, More...);
        return Result;
    }
    template <typename F> static TDelegate CreateLambda(F Function) {
        TDelegate Result;
        Result.BindLambda(Function);
        return Result;
    }
    template <typename F> static TDelegate CreateWeakLambda(const UObject* Object, F Function) {
        TDelegate Result;
        Result.BindWeakLambda(Object, Function);
        return Result;
    }
    void Unbind() { Call = nullptr; }
    bool IsBound() const { return Call && (!Id || IsValid(Model::FindLive(Id))); }
    R Execute(Args... Values) const {
        if (!IsBound()) Model::Fail("Assertion failed: IsBound(), the delegate has no handler");
        return Call(Values...);
    }
    bool ExecuteIfBound(Args... Values) const { return IsBound() ? (Call(Values...), true) : false; }

private:
    uint32 Id = 0;
    std::function<R(Args...)> Call;
};

#define DECLARE_DYNAMIC_MULTICAST_DELEGATE(Name)                                                                       \
    class Name : public TDynamicMulticastDelegate<> {}
#define DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(Name, T1, N1)                                                      \
    class Name : public TDynamicMulticastDelegate<T1> {}
#define DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(Name, T1, N1, T2, N2)                                             \
    class Name : public TDynamicMulticastDelegate<T1, T2> {}
#define DECLARE_DYNAMIC_MULTICAST_DELEGATE_ThreeParams(Name, T1, N1, T2, N2, T3, N3)                                   \
    class Name : public TDynamicMulticastDelegate<T1, T2, T3> {}
#define DECLARE_MULTICAST_DELEGATE(Name)                                                                               \
    class Name : public TMulticastDelegate<> {}
#define DECLARE_MULTICAST_DELEGATE_OneParam(Name, T1)                                                                  \
    class Name : public TMulticastDelegate<T1> {}
#define DECLARE_MULTICAST_DELEGATE_TwoParams(Name, T1, T2)                                                             \
    class Name : public TMulticastDelegate<T1, T2> {}
#define DECLARE_DELEGATE(Name)                                                                                         \
    class Name : public TDelegate<void> {}
#define DECLARE_DELEGATE_OneParam(Name, T1)                                                                            \
    class Name : public TDelegate<void, T1> {}
#define DECLARE_DELEGATE_RetVal(R, Name)                                                                               \
    class Name : public TDelegate<R> {}
#define DECLARE_DELEGATE_RetVal_OneParam(R, Name, T1)                                                                  \
    class Name : public TDelegate<R, T1> {}

/** The parent of every UINTERFACE. */
class UInterface : public UObject {
    ENGINE_CLASS(UInterface, UObject)
};
