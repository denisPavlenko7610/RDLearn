// The world: actors, their components, timers, overlaps and rays.
#pragma once
#include "Object.h"

class AActor;
class AController;
class APawn;
class APlayerController;
class AGameModeBase;
class AGameStateBase;
class UGameInstance;
class UDamageType;
class UPrimitiveComponent;
class USceneComponent;
class UWorldSubsystem;

enum ECollisionChannel { ECC_WorldStatic, ECC_WorldDynamic, ECC_Pawn, ECC_Visibility, ECC_Camera, ECC_PhysicsBody };
enum ECollisionResponse { ECR_Ignore, ECR_Overlap, ECR_Block };
namespace ECollisionEnabled {
enum Type { NoCollision, QueryOnly, PhysicsOnly, QueryAndPhysics };
}
namespace EEndPlayReason {
enum Type { Destroyed, LevelTransition, EndPlayInEditor, RemovedFromWorld, Quit };
}
enum class ESpawnActorCollisionHandlingMethod : uint8 { Undefined, AlwaysSpawn, AdjustIfPossibleButAlwaysSpawn, DontSpawnIfColliding };
enum ELevelTick { LEVELTICK_TimeOnly, LEVELTICK_ViewportsOnly, LEVELTICK_All };

struct FTickFunction {
    bool bCanEverTick = false;
    bool bStartWithTickEnabled = true;
    float TickInterval = 0;
    bool bIsEnabled = true;
    double Waited = 0;
};
using FActorTickFunction = FTickFunction;
using FActorComponentTickFunction = FTickFunction;

struct FHitResult {
    bool bBlockingHit = false;
    float Distance = 0;
    float Time = 1;
    FVector Location;
    FVector ImpactPoint;
    FVector ImpactNormal;
    FName BoneName;
    AActor* GetActor() const { return Actor; }
    UPrimitiveComponent* GetComponent() const { return Component; }
    AActor* Actor = nullptr;
    UPrimitiveComponent* Component = nullptr;
};

struct FCollisionQueryParams {
    FCollisionQueryParams() = default;
    FCollisionQueryParams(FName, bool, const AActor* Ignored = nullptr) { AddIgnoredActor(Ignored); }
    void AddIgnoredActor(const AActor* Actor) { Ignored.push_back(Actor); }
    std::vector<const AActor*> Ignored;
};

struct FActorSpawnParameters {
    AActor* Owner = nullptr;
    APawn* Instigator = nullptr;
    FName Name;
    ESpawnActorCollisionHandlingMethod SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::Undefined;
};

struct FDamageEvent {
    TSubclassOf<UDamageType> DamageTypeClass;
};
class UDamageType : public UObject {
    ENGINE_CLASS(UDamageType, UObject)
};

// ---- Components ----

class UActorComponent : public UObject {
    ENGINE_CLASS(UActorComponent, UObject)
    FTickFunction PrimaryComponentTick;
    AActor* GetOwner() const;
    template <typename T> T* GetOwner() const { return Cast<T>(GetOwner()); }
    virtual void BeginPlay() {}
    virtual void EndPlay(const EEndPlayReason::Type Reason) {}
    virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) {}
    virtual void InitializeComponent() {}
    void SetComponentTickEnabled(bool bEnabled) { PrimaryComponentTick.bIsEnabled = bEnabled; }
    void Activate(bool bReset = false) { bIsActive = true; }
    void Deactivate() { bIsActive = false; }
    bool IsActive() const { return bIsActive; }
    void RegisterComponent();
    void DestroyComponent();
    bool bHasBegunPlay = false;
    bool bIsActive = true;
};

struct FAttachmentTransformRules {
    bool bKeepsWorld;
    static const FAttachmentTransformRules KeepRelativeTransform, KeepWorldTransform, SnapToTargetNotIncludingScale;
};
inline const FAttachmentTransformRules FAttachmentTransformRules::KeepRelativeTransform{false},
    FAttachmentTransformRules::KeepWorldTransform{true}, FAttachmentTransformRules::SnapToTargetNotIncludingScale{false};

class USceneComponent : public UActorComponent {
    ENGINE_CLASS(USceneComponent, UActorComponent)
    void SetupAttachment(USceneComponent* Parent, FName Socket = NAME_None);
    void AttachToComponent(USceneComponent* Parent, const FAttachmentTransformRules& Rules, FName Socket = NAME_None);
    USceneComponent* GetAttachParent() const { return AttachParent; }

    void SetRelativeLocation(const FVector& Value) { RelativeLocation = Value; Moved(); }
    void SetRelativeRotation(const FRotator& Value) { RelativeRotation = Value; Moved(); }
    void SetRelativeScale3D(const FVector& Value) { RelativeScale3D = Value; Moved(); }
    void AddRelativeLocation(const FVector& Value) { SetRelativeLocation(RelativeLocation + Value); }
    void AddRelativeRotation(const FRotator& Value) { SetRelativeRotation(RelativeRotation + Value); }
    void AddLocalRotation(const FRotator& Value) { AddRelativeRotation(Value); }
    const FVector& GetRelativeLocation() const { return RelativeLocation; }
    const FRotator& GetRelativeRotation() const { return RelativeRotation; }

    void SetWorldLocation(const FVector& Value);
    void SetWorldRotation(const FRotator& Value);
    void AddWorldOffset(const FVector& Value) { SetWorldLocation(GetComponentLocation() + Value); }
    void AddWorldRotation(const FRotator& Value) { SetWorldRotation(GetComponentRotation() + Value); }
    FVector GetComponentLocation() const;
    FRotator GetComponentRotation() const;
    FVector GetComponentScale() const;
    FTransform GetComponentTransform() const { return {GetComponentRotation(), GetComponentLocation(), GetComponentScale()}; }
    FVector GetForwardVector() const { return GetComponentRotation().Vector(); }
    FVector GetRightVector() const { return GetComponentRotation().RotateVector({0, 1, 0}); }
    FVector GetUpVector() const { return GetComponentRotation().RotateVector({0, 0, 1}); }
    void SetVisibility(bool bVisible) { bIsVisible = bVisible; }
    bool IsVisible() const { return bIsVisible; }
    void SetHiddenInGame(bool bHidden) { bIsVisible = !bHidden; }

    USceneComponent* AttachParent = nullptr;
    FVector RelativeLocation;
    FRotator RelativeRotation;
    FVector RelativeScale3D{1};
    bool bIsVisible = true;

private:
    void Moved();
};

class FComponentBeginOverlapSignature
    : public TDynamicMulticastDelegate<UPrimitiveComponent*, AActor*, UPrimitiveComponent*, int32, bool, const FHitResult&> {};
class FComponentEndOverlapSignature : public TDynamicMulticastDelegate<UPrimitiveComponent*, AActor*, UPrimitiveComponent*, int32> {};
class FComponentHitSignature
    : public TDynamicMulticastDelegate<UPrimitiveComponent*, AActor*, UPrimitiveComponent*, FVector, const FHitResult&> {};

/** Has a shape: the others can touch it, bump into it and see it with a ray. */
class UPrimitiveComponent : public USceneComponent {
    ENGINE_CLASS(UPrimitiveComponent, USceneComponent)
    FComponentBeginOverlapSignature OnComponentBeginOverlap;
    FComponentEndOverlapSignature OnComponentEndOverlap;
    FComponentHitSignature OnComponentHit;

    void SetGenerateOverlapEvents(bool bValue) { bGenerateOverlapEvents = bValue; }
    bool GetGenerateOverlapEvents() const { return bGenerateOverlapEvents; }
    void SetCollisionEnabled(ECollisionEnabled::Type Value) { Collision = Value; }
    ECollisionEnabled::Type GetCollisionEnabled() const { return Collision; }
    void SetCollisionObjectType(ECollisionChannel Value) { Channel = Value; }
    void SetCollisionResponseToAllChannels(ECollisionResponse Value) { Responses.fill(Value); }
    void SetCollisionResponseToChannel(ECollisionChannel To, ECollisionResponse Value) { Responses[To] = Value; }
    ECollisionResponse GetCollisionResponseToChannel(ECollisionChannel To) const { return Responses[To]; }
    void SetCollisionProfileName(const FName& Profile);
    void SetSimulatePhysics(bool bValue) { bSimulatesPhysics = bValue; }
    bool IsSimulatingPhysics() const { return bSimulatesPhysics; }
    bool IsOverlappingActor(const AActor* Other) const;
    template <typename L> void GetOverlappingActors(L& Actors) const {
        for (const auto Other : Touching)
            if (AActor* Actor = OwnerOf(Other)) Actors.AddUnique(Actor);
    }

    /** Half of the box around the shape, in the world. */
    virtual FVector GetHalfSize() const { return GetComponentScale() * 50; }
    virtual bool IsRound() const { return false; }

    std::vector<UPrimitiveComponent*> Touching;
    bool bGenerateOverlapEvents = false;
    bool bSimulatesPhysics = false;
    ECollisionEnabled::Type Collision = ECollisionEnabled::QueryAndPhysics;
    ECollisionChannel Channel = ECC_WorldDynamic;
    std::array<ECollisionResponse, 6> Responses{ECR_Block, ECR_Block, ECR_Block, ECR_Block, ECR_Block, ECR_Block};

private:
    static AActor* OwnerOf(UPrimitiveComponent* Component);
};

class UStaticMesh : public UObject {
    ENGINE_CLASS(UStaticMesh, UObject)
};
class UMaterialInterface : public UObject {
    ENGINE_CLASS(UMaterialInterface, UObject)
};
class USoundBase : public UObject {
    ENGINE_CLASS(USoundBase, UObject)
};

/** Without a mesh the model shows a cube with a side of one meter. */
class UStaticMeshComponent : public UPrimitiveComponent {
    ENGINE_CLASS(UStaticMeshComponent, UPrimitiveComponent)
    bool SetStaticMesh(UStaticMesh* Mesh) { return StaticMesh = Mesh, true; }
    void SetMaterial(int32 Slot, UMaterialInterface* Value) { Material = Value; }
    TObjectPtr<UStaticMesh> StaticMesh;
    TObjectPtr<UMaterialInterface> Material;
};
class USkeletalMeshComponent : public UPrimitiveComponent {
    ENGINE_CLASS(USkeletalMeshComponent, UPrimitiveComponent)
    USkeletalMeshComponent() { SetCollisionProfileName(TEXT("NoCollision")); }
};
class UShapeComponent : public UPrimitiveComponent {
    ENGINE_CLASS(UShapeComponent, UPrimitiveComponent)
    UShapeComponent();
};
class USphereComponent : public UShapeComponent {
    ENGINE_CLASS(USphereComponent, UShapeComponent)
    void InitSphereRadius(float Value) { SphereRadius = Value; }
    void SetSphereRadius(float Value) { SphereRadius = Value; }
    float GetScaledSphereRadius() const { return SphereRadius * static_cast<float>(GetComponentScale().X); }
    FVector GetHalfSize() const override { return FVector(GetScaledSphereRadius()); }
    bool IsRound() const override { return true; }
    float SphereRadius = 32;
};
class UBoxComponent : public UShapeComponent {
    ENGINE_CLASS(UBoxComponent, UShapeComponent)
    void InitBoxExtent(const FVector& Value) { BoxExtent = Value; }
    void SetBoxExtent(const FVector& Value) { BoxExtent = Value; }
    FVector GetScaledBoxExtent() const { return GetHalfSize(); }
    FVector GetHalfSize() const override { return GetComponentScale() * BoxExtent; }
    FVector BoxExtent{32};
};
class UCapsuleComponent : public UShapeComponent {
    ENGINE_CLASS(UCapsuleComponent, UShapeComponent)
    void InitCapsuleSize(float Radius, float HalfHeight) { CapsuleRadius = Radius, CapsuleHalfHeight = HalfHeight; }
    void SetCapsuleSize(float Radius, float HalfHeight) { InitCapsuleSize(Radius, HalfHeight); }
    float GetScaledCapsuleHalfHeight() const { return CapsuleHalfHeight; }
    FVector GetHalfSize() const override { return {CapsuleRadius, CapsuleRadius, CapsuleHalfHeight}; }
    float CapsuleRadius = 34;
    float CapsuleHalfHeight = 88;
};

class USpringArmComponent : public USceneComponent {
    ENGINE_CLASS(USpringArmComponent, USceneComponent)
    float TargetArmLength = 300;
    bool bUsePawnControlRotation = false;
    bool bEnableCameraLag = false;
};
class UCameraComponent : public USceneComponent {
    ENGINE_CLASS(UCameraComponent, USceneComponent)
    float FieldOfView = 90;
    bool bUsePawnControlRotation = false;
    void SetFieldOfView(float Value) { FieldOfView = Value; }
};
class UPointLightComponent : public USceneComponent {
    ENGINE_CLASS(UPointLightComponent, USceneComponent)
    float Intensity = 5000;
    void SetIntensity(float Value) { Intensity = Value; }
    void SetLightColor(const FLinearColor&) {}
};

// ---- Timers ----

using FTimerDelegate = TDelegate<void>;

struct FTimerHandle {
    int32 Number = 0;
    bool IsValid() const { return Number != 0; }
    void Invalidate() { Number = 0; }
};

class FTimerManager {
public:
    template <typename T, typename F> void SetTimer(FTimerHandle& Handle, T* Object, F Function, float Rate, bool bLoop = false, float FirstDelay = -1) {
        Set(Handle, Object, [Object, Function] { (Object->*Function)(); }, Rate, bLoop, FirstDelay);
    }
    template <typename F>
        requires std::is_invocable_v<F>
    void SetTimer(FTimerHandle& Handle, F Function, float Rate, bool bLoop = false, float FirstDelay = -1) {
        Set(Handle, nullptr, Function, Rate, bLoop, FirstDelay);
    }
    void SetTimer(FTimerHandle& Handle, const FTimerDelegate& Action, float Rate, bool bLoop = false, float FirstDelay = -1) {
        Set(Handle, nullptr, [Action] { Action.ExecuteIfBound(); }, Rate, bLoop, FirstDelay);
    }
    template <typename T, typename F> void SetTimerForNextTick(T* Object, F Function) {
        FTimerHandle Handle;
        Set(Handle, Object, [Object, Function] { (Object->*Function)(); }, 0.0001f, false, -1);
    }
    void ClearTimer(FTimerHandle& Handle);
    void ClearAllTimersForObject(const UObject* Object);
    void PauseTimer(const FTimerHandle& Handle);
    void UnPauseTimer(const FTimerHandle& Handle);
    bool IsTimerActive(const FTimerHandle& Handle) const;
    bool TimerExists(const FTimerHandle& Handle) const { return Find(Handle) != nullptr; }
    float GetTimerRemaining(const FTimerHandle& Handle) const;
    float GetTimerElapsed(const FTimerHandle& Handle) const;
    void Tick(double DeltaTime);

private:
    struct FTimer {
        int32 Number;
        uint32 ObjectId;
        std::function<void()> Call;
        double Rate;
        double Left;
        bool bLoop;
        bool bPaused = false;
    };
    void Set(FTimerHandle& Handle, const UObject* Object, std::function<void()> Call, float Rate, bool bLoop, float FirstDelay);
    const FTimer* Find(const FTimerHandle& Handle) const;
    std::vector<FTimer> Timers;
    int32 LastNumber = 0;
};

// ---- Actors ----

class FTakeAnyDamageSignature : public TDynamicMulticastDelegate<AActor*, float, const UDamageType*, AController*, AActor*> {};
class FActorBeginOverlapSignature : public TDynamicMulticastDelegate<AActor*, AActor*> {};
class FActorDestroyedSignature : public TDynamicMulticastDelegate<AActor*> {};

class AActor : public UObject {
    ENGINE_CLASS(AActor, UObject)
    FActorTickFunction PrimaryActorTick;
    TArray<FName> Tags;
    FTakeAnyDamageSignature OnTakeAnyDamage;
    FActorBeginOverlapSignature OnActorBeginOverlap;
    FActorBeginOverlapSignature OnActorEndOverlap;
    FActorDestroyedSignature OnDestroyed;

    UWorld* GetWorld() const override { return World; }
    FTimerManager& GetWorldTimerManager() const;
    UGameInstance* GetGameInstance() const;
    template <typename T> T* GetGameInstance() const { return Cast<T>(GetGameInstance()); }

    virtual void Tick(float DeltaSeconds) {}
    virtual void PostInitializeComponents() {}
    /** Before BeginPlay: an actor placed in the editor and a spawned one can prepare in different ways. */
    virtual void GetReady(bool bIsPlaced) {}
    virtual void OnConstruction(const FTransform& Transform) {}
    virtual void Destroyed() {}
    virtual float TakeDamage(float DamageAmount, const FDamageEvent& DamageEvent, AController* EventInstigator, AActor* DamageCauser);
    virtual void NotifyActorBeginOverlap(AActor* OtherActor) {}
    virtual void NotifyActorEndOverlap(AActor* OtherActor) {}

    bool SetActorLocation(const FVector& Location, bool bSweep = false, FHitResult* Hit = nullptr);
    bool SetActorRotation(const FRotator& Rotation);
    bool SetActorLocationAndRotation(const FVector& Location, const FRotator& Rotation);
    void SetActorScale3D(const FVector& Scale);
    void SetActorRelativeLocation(const FVector& Location) { SetActorLocation(Location); }
    void AddActorWorldOffset(const FVector& Offset, bool bSweep = false, FHitResult* Hit = nullptr) { SetActorLocation(GetActorLocation() + Offset, bSweep, Hit); }
    void AddActorLocalOffset(const FVector& Offset, bool bSweep = false, FHitResult* Hit = nullptr) {
        AddActorWorldOffset(GetActorRotation().RotateVector(Offset), bSweep, Hit);
    }
    void AddActorWorldRotation(const FRotator& Rotation) { SetActorRotation(GetActorRotation() + Rotation); }
    void AddActorLocalRotation(const FRotator& Rotation) { SetActorRotation(GetActorRotation() + Rotation); }
    FVector GetActorLocation() const { return RootComponent ? RootComponent->GetComponentLocation() : FVector(); }
    FRotator GetActorRotation() const { return RootComponent ? RootComponent->GetComponentRotation() : FRotator(); }
    FVector GetActorScale3D() const { return RootComponent ? RootComponent->GetComponentScale() : FVector(1); }
    FTransform GetActorTransform() const { return {GetActorRotation(), GetActorLocation(), GetActorScale3D()}; }
    FVector GetActorForwardVector() const { return GetActorRotation().RotateVector({1, 0, 0}); }
    FVector GetActorRightVector() const { return GetActorRotation().RotateVector({0, 1, 0}); }
    FVector GetActorUpVector() const { return GetActorRotation().RotateVector({0, 0, 1}); }
    virtual FVector GetVelocity() const { return FVector(); }
    float GetDistanceTo(const AActor* Other) const { return static_cast<float>(FVector::Dist(GetActorLocation(), Other->GetActorLocation())); }
    float GetSquaredDistanceTo(const AActor* Other) const { return static_cast<float>(FVector::DistSquared(GetActorLocation(), Other->GetActorLocation())); }

    USceneComponent* GetRootComponent() const { return RootComponent; }
    bool SetRootComponent(USceneComponent* Component) { return RootComponent = Component, true; }
    template <typename T> T* FindComponentByClass() const {
        for (UActorComponent* Component : AllComponents())
            if (T* Found = Cast<T>(Component)) return Found;
        return nullptr;
    }
    template <typename T> T* GetComponentByClass() const { return FindComponentByClass<T>(); }
    template <typename T, typename L> void GetComponents(L& Result) const {
        for (UActorComponent* Component : AllComponents())
            if (T* Found = Cast<T>(Component)) Result.Add(Found);
    }
    std::vector<UActorComponent*> AllComponents() const;

    void SetActorTickEnabled(bool bEnabled) { PrimaryActorTick.bIsEnabled = bEnabled; }
    bool IsActorTickEnabled() const { return PrimaryActorTick.bIsEnabled; }
    void SetActorTickInterval(float Interval) { PrimaryActorTick.TickInterval = Interval; }
    void SetActorHiddenInGame(bool bHidden) { bIsHidden = bHidden; }
    bool IsHidden() const { return bIsHidden; }
    void SetActorEnableCollision(bool bEnabled) { bHasCollision = bEnabled; }
    bool GetActorEnableCollision() const { return bHasCollision; }
    void SetLifeSpan(float Seconds);
    bool Destroy();
    bool HasActorBegunPlay() const { return bHasBegunPlay; }
    bool IsActorBeingDestroyed() const { return bIsGarbage; }
    bool ActorHasTag(const FName& Tag) const { return Tags.Contains(Tag); }
    void SetOwner(AActor* Value) { Owner = Value; }
    AActor* GetOwner() const { return Owner; }
    void SetInstigator(APawn* Value) { Instigator = Value; }
    APawn* GetInstigator() const { return Instigator; }
    AController* GetInstigatorController() const;
    FString GetActorNameOrLabel() const { return Label.IsEmpty() ? GetName() : Label; }
    FString GetActorLabel() const { return GetActorNameOrLabel(); }
    void SetActorLabel(const FString& Value) { Label = Value; }
    void AddReferencedObjects(FReferenceCollector& Collector) const override;

protected:
    virtual void BeginPlay() {}
    virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) {}
    TObjectPtr<USceneComponent> RootComponent;

private:
    friend class UWorld;
    void StartPlay();
    void StopPlay(EEndPlayReason::Type Reason);
    UWorld* World = nullptr;
    AActor* Owner = nullptr;
    APawn* Instigator = nullptr;
    FString Label;
    FTimerHandle LifeTimer;
    bool bHasBegunPlay = false;
    bool bIsHidden = false;
    bool bHasCollision = true;
};

// ---- World ----

class UWorld : public UObject {
    ENGINE_CLASS(UWorld, UObject)
    UWorld* GetWorld() const override { return const_cast<UWorld*>(this); }

    template <typename T>
    T* SpawnActor(const FVector& Location = FVector(), const FRotator& Rotation = FRotator(), const FActorSpawnParameters& Parameters = {}) {
        return static_cast<T*>(Spawn(T::StaticClass(), Location, Rotation, Parameters));
    }
    template <typename T>
    T* SpawnActor(UClass* Class, const FVector& Location = FVector(), const FRotator& Rotation = FRotator(), const FActorSpawnParameters& Parameters = {}) {
        return Cast<T>(Spawn(Class, Location, Rotation, Parameters));
    }
    template <typename T> T* SpawnActor(UClass* Class, const FTransform& Place, const FActorSpawnParameters& Parameters = {}) {
        return Cast<T>(Spawn(Class, Place.GetLocation(), Place.Rotator(), Parameters));
    }
    AActor* Spawn(UClass* Class, const FVector& Location, const FRotator& Rotation, const FActorSpawnParameters& Parameters);
    bool DestroyActor(AActor* Actor) { return Actor && Actor->Destroy(); }

    float GetTimeSeconds() const { return static_cast<float>(Time); }
    float GetDeltaSeconds() const { return DeltaTime; }
    FTimerManager& GetTimerManager() { return Timers; }
    bool HasBegunPlay() const { return bHasBegunPlay; }

    AGameModeBase* GetAuthGameMode() const { return GameMode; }
    template <typename T> T* GetAuthGameMode() const { return Cast<T>(GameMode); }
    AGameStateBase* GetGameState() const { return GameState; }
    template <typename T> T* GetGameState() const { return Cast<T>(GameState); }
    APlayerController* GetFirstPlayerController() const { return PlayerController; }
    UGameInstance* GetGameInstance() const { return GameInstance; }
    template <typename T> T* GetGameInstance() const { return Cast<T>(GameInstance); }
    template <typename T> T* GetSubsystem() { return static_cast<T*>(FindSubsystem(T::StaticClass())); }
    void ServerTravel(const FString&) {}

    bool LineTraceSingleByChannel(FHitResult& Hit, const FVector& Start, const FVector& End, ECollisionChannel Channel, const FCollisionQueryParams& Parameters = {}) const;
    bool SweepSingleBySize(FHitResult& Hit, const FVector& Start, const FVector& End, const FVector& HalfSize, ECollisionChannel Channel, const FCollisionQueryParams& Parameters = {}) const;

    void UpdateOverlaps(AActor* Actor);
    void StartPlay();
    void Step(float Seconds);
    void StopPlay();
    void AddReferencedObjects(FReferenceCollector& Collector) const override;

    std::vector<AActor*> Actors;
    AGameModeBase* GameMode = nullptr;
    AGameStateBase* GameState = nullptr;
    APlayerController* PlayerController = nullptr;
    UGameInstance* GameInstance = nullptr;
    std::map<UClass*, UObject*> Subsystems;

private:
    UObject* FindSubsystem(UClass* Class);
    FTimerManager Timers;
    double Time = 0;
    float DeltaTime = 0;
    bool bHasBegunPlay = false;
};

template <typename T> class TActorIterator {
public:
    explicit TActorIterator(const UWorld* World, UClass* Class = nullptr) {
        for (AActor* Actor : World->Actors)
            if (T* Found = Cast<T>(Actor); Found && !Actor->bIsGarbage && (!Class || Actor->IsA(Class))) List.push_back(Found);
    }
    explicit operator bool() const { return Index < List.size(); }
    TActorIterator& operator++() { return ++Index, *this; }
    T* operator*() const { return List[Index]; }
    T* operator->() const { return List[Index]; }

private:
    std::vector<T*> List;
    std::size_t Index = 0;
};
