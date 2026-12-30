// The rules of a game: who plays, what the keys mean, what is saved.
#pragma once
#include "World.h"

// ---- Subsystems and the game instance ----

class FSubsystemCollectionBase {};

class USubsystem : public UObject {
    ENGINE_CLASS(USubsystem, UObject)
    virtual void Initialize(FSubsystemCollectionBase& Collection) {}
    virtual void Deinitialize() {}
};
class UWorldSubsystem : public USubsystem {
    ENGINE_CLASS(UWorldSubsystem, USubsystem)
};
class UGameInstanceSubsystem : public USubsystem {
    ENGINE_CLASS(UGameInstanceSubsystem, USubsystem)
    UGameInstance* GetGameInstance() const;
};
class ULocalPlayerSubsystem : public USubsystem {
    ENGINE_CLASS(ULocalPlayerSubsystem, USubsystem)
};

/** Lives from the start of the program to its end, through all levels. */
class UGameInstance : public UObject {
    ENGINE_CLASS(UGameInstance, UObject)
    virtual void Init() {}
    virtual void Shutdown() {}
    UWorld* GetWorld() const override { return World; }
    template <typename T> T* GetSubsystem() { return static_cast<T*>(FindSubsystem(T::StaticClass())); }
    void AddReferencedObjects(FReferenceCollector& Collector) const override;
    UWorld* World = nullptr;

private:
    UObject* FindSubsystem(UClass* Class);
    std::map<UClass*, UObject*> Subsystems;
};

// ---- Input ----

enum class ETriggerEvent : uint8 { None, Triggered, Started, Ongoing, Canceled, Completed };
enum class EInputActionValueType : uint8 { Boolean, Axis1D, Axis2D, Axis3D };

struct FKey {
    const TCHAR* Name;
    bool operator==(const FKey& Other) const { return FString(Name) == FString(Other.Name); }
};
struct EKeys {
    static constexpr FKey W{u"W"}, A{u"A"}, S{u"S"}, D{u"D"}, E{u"E"}, F{u"F"}, Q{u"Q"}, R{u"R"}, SpaceBar{u"SpaceBar"},
        LeftShift{u"LeftShift"}, Escape{u"Escape"}, LeftMouseButton{u"LeftMouseButton"}, RightMouseButton{u"RightMouseButton"},
        Up{u"Up"}, Down{u"Down"}, Left{u"Left"}, Right{u"Right"}, One{u"One"}, Two{u"Two"};
};

struct FInputActionValue {
    FVector Value;
    template <typename T> T Get() const {
        if constexpr (std::is_same_v<T, bool>) return !Value.IsNearlyZero();
        else if constexpr (std::is_same_v<T, FVector2D>) return {Value.X, Value.Y};
        else if constexpr (std::is_same_v<T, FVector>) return Value;
        else return static_cast<T>(Value.X);
    }
};

class UInputAction : public UObject {
    ENGINE_CLASS(UInputAction, UObject)
    EInputActionValueType ValueType = EInputActionValueType::Boolean;
};
class UInputModifier : public UObject {
    ENGINE_CLASS(UInputModifier, UObject)
    virtual FVector Change(const FVector& Value) const { return Value; }
};
class UInputModifierNegate : public UInputModifier {
    ENGINE_CLASS(UInputModifierNegate, UInputModifier)
    FVector Change(const FVector& Value) const override { return Value * -1; }
};
/** A key gives a number along X; this one puts it along Y. */
class UInputModifierSwizzleAxis : public UInputModifier {
    ENGINE_CLASS(UInputModifierSwizzleAxis, UInputModifier)
    FVector Change(const FVector& Value) const override { return {Value.Y, Value.X, Value.Z}; }
};
struct FEnhancedActionKeyMapping {
    const UInputAction* Action;
    FKey Key;
    TArray<TObjectPtr<UInputModifier>> Modifiers;
};
class UInputMappingContext : public UObject {
    ENGINE_CLASS(UInputMappingContext, UObject)
    FEnhancedActionKeyMapping& MapKey(const UInputAction* Action, FKey Key) { return Mappings.emplace_back(Action, Key); }
    void AddReferencedObjects(FReferenceCollector& Collector) const override;
    std::vector<FEnhancedActionKeyMapping> Mappings;
};
class UEnhancedInputLocalPlayerSubsystem : public ULocalPlayerSubsystem {
    ENGINE_CLASS(UEnhancedInputLocalPlayerSubsystem, ULocalPlayerSubsystem)
    void AddMappingContext(const UInputMappingContext* Context, int32 Priority);
    void RemoveMappingContext(const UInputMappingContext* Context) { std::erase(Contexts, Context); }
    void ClearAllMappings() { Contexts.clear(); }
    void AddReferencedObjects(FReferenceCollector& Collector) const override;
    std::vector<const UInputMappingContext*> Contexts;
};
class ULocalPlayer : public UObject {
    ENGINE_CLASS(ULocalPlayer, UObject)
    template <typename T> T* GetSubsystem() const { return Cast<T>(Input.Get()); }
    template <typename T> static T* GetSubsystem(const ULocalPlayer* Player) { return Player ? Player->GetSubsystem<T>() : nullptr; }
    void AddReferencedObjects(FReferenceCollector& Collector) const override;
    TObjectPtr<UEnhancedInputLocalPlayerSubsystem> Input;
};

class UInputComponent : public UActorComponent {
    ENGINE_CLASS(UInputComponent, UActorComponent)
};
class UEnhancedInputComponent : public UInputComponent {
    ENGINE_CLASS(UEnhancedInputComponent, UInputComponent)
    template <typename T, typename C> void BindAction(const UInputAction* Action, ETriggerEvent Event, T* Object, void (C::*Function)(const FInputActionValue&)) {
        Bindings.push_back({Action, Event, Object->Id, [Object, Function](const FInputActionValue& Value) { (Object->*Function)(Value); }});
    }
    template <typename T, typename C> void BindAction(const UInputAction* Action, ETriggerEvent Event, T* Object, void (C::*Function)()) {
        Bindings.push_back({Action, Event, Object->Id, [Object, Function](const FInputActionValue&) { (Object->*Function)(); }});
    }
    struct FBinding {
        const UInputAction* Action;
        ETriggerEvent Event;
        uint32 ObjectId;
        std::function<void(const FInputActionValue&)> Call;
    };
    void Send(const UInputAction* Action, ETriggerEvent Event, const FInputActionValue& Value);
    std::vector<FBinding> Bindings;
};

// ---- Pawns ----

class APlayerState : public AActor {
    ENGINE_CLASS(APlayerState, AActor)
    float GetScore() const { return Score; }
    void SetScore(float Value) { Score = Value; }
    FString GetPlayerName() const { return PlayerName; }
    void SetPlayerName(const FString& Value) { PlayerName = Value; }

private:
    float Score = 0;
    FString PlayerName = u"Player";
};

enum class EAutoPossessAI : uint8 { Disabled, PlacedInWorld, Spawned, PlacedInWorldOrSpawned };

/** A body that a controller can drive. */
class APawn : public AActor {
    ENGINE_CLASS(APawn, AActor)
    bool bUseControllerRotationYaw = false;
    EAutoPossessAI AutoPossessAI = EAutoPossessAI::PlacedInWorld;
    TSubclassOf<AController> AIControllerClass = DefaultAIController();
    void SpawnDefaultController();
    void GetReady(bool bIsPlaced) override;
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) {}
    virtual void PossessedBy(AController* NewController) {}
    virtual void UnPossessed() {}
    AController* GetController() const { return Controller; }
    template <typename T> T* GetController() const { return Cast<T>(Controller); }
    template <typename T> T* GetPlayerState() const { return Cast<T>(GetPlayerState()); }
    APlayerState* GetPlayerState() const;
    bool IsPlayerControlled() const;
    bool IsLocallyControlled() const { return IsPlayerControlled(); }
    FRotator GetControlRotation() const;
    void AddMovementInput(const FVector& Direction, float Scale = 1, bool bForce = false) { PendingInput += Direction * Scale; }
    void AddControllerYawInput(float Value);
    void AddControllerPitchInput(float Value);
    FVector ConsumeMovementInputVector() { return std::exchange(PendingInput, FVector()); }
    AController* Controller = nullptr;

private:
    static UClass* DefaultAIController();
    FVector PendingInput;
};

class UCharacterMovementComponent : public UActorComponent {
    ENGINE_CLASS(UCharacterMovementComponent, UActorComponent)
    UCharacterMovementComponent() { PrimaryComponentTick.bCanEverTick = true; }
    float MaxWalkSpeed = 600;
    float JumpZVelocity = 420;
    float GravityScale = 1;
    float AirControl = 0.05f;
    bool bOrientRotationToMovement = false;
    /** Without a controller a character stands still, unless this is on. */
    bool bRunPhysicsWithNoController = false;
    FRotator RotationRate{0, 360, 0};
    FVector Velocity;
    bool IsFalling() const { return bIsFalling; }
    bool IsMovingOnGround() const { return !bIsFalling; }
    void StopMovementImmediately() { Velocity = FVector(); }
    void DisableMovement() { bIsDisabled = true; }
    void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;
    bool bIsFalling = false;
    bool bIsDisabled = false;
};

/** A pawn with legs: walks, falls and jumps. */
class ACharacter : public APawn {
    ENGINE_CLASS(ACharacter, APawn)
    ACharacter();
    UCapsuleComponent* GetCapsuleComponent() const { return Capsule; }
    USkeletalMeshComponent* GetMesh() const { return Mesh; }
    UCharacterMovementComponent* GetCharacterMovement() const { return Movement; }
    FVector GetVelocity() const override { return Movement->Velocity; }
    bool CanJump() const { return !Movement->bIsFalling; }
    virtual void Jump();
    virtual void StopJumping() {}
    virtual void Landed(const FHitResult& Hit) {}
    void LaunchCharacter(const FVector& LaunchVelocity, bool bXYOverride, bool bZOverride);

private:
    UCapsuleComponent* Capsule;
    USkeletalMeshComponent* Mesh;
    UCharacterMovementComponent* Movement;
};

class AController : public AActor {
    ENGINE_CLASS(AController, AActor)
    void Possess(APawn* NewPawn);
    void UnPossess();
    APawn* GetPawn() const { return Pawn; }
    template <typename T> T* GetPawn() const { return Cast<T>(Pawn); }
    FRotator GetControlRotation() const { return ControlRotation; }
    void SetControlRotation(const FRotator& Value) { ControlRotation = Value; }
    void AddReferencedObjects(FReferenceCollector& Collector) const override;
    TObjectPtr<APlayerState> PlayerState;

protected:
    virtual void OnPossess(APawn* NewPawn) {}
    virtual void OnUnPossess() {}

private:
    APawn* Pawn = nullptr;
    FRotator ControlRotation;
};

class APlayerController : public AController {
    ENGINE_CLASS(APlayerController, AController)
    ULocalPlayer* GetLocalPlayer() const { return Player; }
    void SetShowMouseCursor(bool bShow) { bShowMouseCursor = bShow; }
    bool bShowMouseCursor = false;
    void ReadInput(float Seconds);
    void AddReferencedObjects(FReferenceCollector& Collector) const override;
    TObjectPtr<ULocalPlayer> Player;
    TObjectPtr<UInputComponent> InputComponent;
    std::vector<FKey> Pressed;

private:
    std::map<const UInputAction*, FVector> Active;
};
class AAIController : public AController {
    ENGINE_CLASS(AAIController, AController)
};

// ---- Rules ----

class APlayerStart : public AActor {
    ENGINE_CLASS(APlayerStart, AActor)
    APlayerStart() { RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root")); }
};

class AGameStateBase : public AActor {
    ENGINE_CLASS(AGameStateBase, AActor)
    TArray<TObjectPtr<APlayerState>> PlayerArray;
    float GetServerWorldTimeSeconds() const { return GetWorld()->GetTimeSeconds(); }
};

class AGameModeBase : public AActor {
    ENGINE_CLASS(AGameModeBase, AActor)
    TSubclassOf<APawn> DefaultPawnClass = APawn::StaticClass();
    TSubclassOf<APlayerController> PlayerControllerClass = APlayerController::StaticClass();
    TSubclassOf<AGameStateBase> GameStateClass = AGameStateBase::StaticClass();
    TSubclassOf<APlayerState> PlayerStateClass = APlayerState::StaticClass();
    virtual void InitGame(const FString& MapName, const FString& Options, FString& ErrorMessage) {}
    virtual void PostLogin(APlayerController* NewPlayer) {}
    virtual void RestartPlayer(AController* NewPlayer);
    void StartPlay();
    template <typename T> T* GetGameState() const { return Cast<T>(GetWorld()->GameState); }
};
class AGameMode : public AGameModeBase {
    ENGINE_CLASS(AGameMode, AGameModeBase)
};

// ---- Data and saving ----

class UDataAsset : public UObject {
    ENGINE_CLASS(UDataAsset, UObject)
};
class UPrimaryDataAsset : public UDataAsset {
    ENGINE_CLASS(UPrimaryDataAsset, UDataAsset)
};
struct FTableRowBase {
    virtual ~FTableRowBase() = default;
};
class UDataTable : public UObject {
    ENGINE_CLASS(UDataTable, UObject)
    template <typename T> void AddRow(const FName& Name, const T& Row) { Rows.emplace_back(Name, std::make_shared<T>(Row)); }
    template <typename T> T* FindRow(const FName& Name, const TCHAR* Context, bool bWarn = true) const {
        for (const auto& [Key, Row] : Rows)
            if (Key == Name) return dynamic_cast<T*>(Row.get());
        if (bWarn) Model::Print("LogDataTable: Warning: row '" + Name.ToString().ToNarrow() + "' not found. Context: " + Model::Narrow(Context));
        return nullptr;
    }
    TArray<FName> GetRowNames() const;
    std::vector<std::pair<FName, std::shared_ptr<FTableRowBase>>> Rows;
};
class USaveGame : public UObject {
    ENGINE_CLASS(USaveGame, UObject)
};

inline void DrawDebugLine(const UWorld*, const FVector&, const FVector&, FColor, bool = false, float = -1, uint8 = 0, float = 0) {}
inline void DrawDebugSphere(const UWorld*, const FVector&, float, int32, FColor, bool = false, float = -1, uint8 = 0, float = 0) {}

struct UGameplayStatics {
    static APlayerController* GetPlayerController(const UObject* Context, int32 Index) { return Context->GetWorld()->PlayerController; }
    static APawn* GetPlayerPawn(const UObject* Context, int32 Index);
    static ACharacter* GetPlayerCharacter(const UObject* Context, int32 Index) { return Cast<ACharacter>(GetPlayerPawn(Context, Index)); }
    static AGameModeBase* GetGameMode(const UObject* Context) { return Context->GetWorld()->GameMode; }
    static UGameInstance* GetGameInstance(const UObject* Context) { return Context->GetWorld()->GameInstance; }
    static float ApplyDamage(AActor* Target, float Damage, AController* Instigator, AActor* Causer, TSubclassOf<UDamageType> Type);
    static bool ApplyRadialDamage(const UObject* Context, float Damage, const FVector& Origin, float Radius, TSubclassOf<UDamageType> Type,
                                  const TArray<AActor*>& Ignored, AActor* Causer = nullptr, AController* Instigator = nullptr, bool bFullDamage = false);
    template <typename T> static void GetAllActorsOfClass(const UObject* Context, TSubclassOf<T> Class, TArray<AActor*>& Result) {
        Result.Reset();
        for (AActor* Actor : Context->GetWorld()->Actors)
            if (Actor->IsA(Class.Get())) Result.Add(Actor);
    }
    static void GetAllActorsOfClass(const UObject* Context, UClass* Class, TArray<AActor*>& Result) { GetAllActorsOfClass<AActor>(Context, Class, Result); }
    static AActor* GetActorOfClass(const UObject* Context, UClass* Class);
    static void PlaySoundAtLocation(const UObject* Context, USoundBase* Sound, const FVector& Location) {}
    static bool SetGamePaused(const UObject* Context, bool bPaused);
    static float GetTimeSeconds(const UObject* Context) { return Context->GetWorld()->GetTimeSeconds(); }

    static USaveGame* CreateSaveGameObject(TSubclassOf<USaveGame> Class) { return Cast<USaveGame>(Model::CreateObject(Class, nullptr)); }
    static bool SaveGameToSlot(USaveGame* Object, const FString& Slot, int32 User);
    static USaveGame* LoadGameFromSlot(const FString& Slot, int32 User);
    static bool DoesSaveGameExist(const FString& Slot, int32 User);
    static bool DeleteGameInSlot(const FString& Slot, int32 User);
};

class UEngine {
public:
    void AddOnScreenDebugMessage(int32 Key, float Seconds, FColor Color, const FString& Text);
    void ForceGarbageCollection(bool bFull = false) { CollectGarbage(); }
};
extern UEngine* GEngine;
