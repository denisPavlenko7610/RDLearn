#include "Game.h"
#include "Lesson.h"
#include "Model.h"

ENGINE_CLASS_BODY(USubsystem)
ENGINE_CLASS_BODY(UWorldSubsystem)
ENGINE_CLASS_BODY(UGameInstanceSubsystem)
ENGINE_CLASS_BODY(ULocalPlayerSubsystem)
ENGINE_CLASS_BODY(UGameInstance)
ENGINE_CLASS_BODY(UInputAction)
ENGINE_CLASS_BODY(UInputModifier)
ENGINE_CLASS_BODY(UInputModifierNegate)
ENGINE_CLASS_BODY(UInputModifierSwizzleAxis)
ENGINE_CLASS_BODY(UInputMappingContext)
ENGINE_CLASS_BODY(UEnhancedInputLocalPlayerSubsystem)
ENGINE_CLASS_BODY(ULocalPlayer)
ENGINE_CLASS_BODY(UInputComponent)
ENGINE_CLASS_BODY(UEnhancedInputComponent)
ENGINE_CLASS_BODY(APlayerState)
ENGINE_CLASS_BODY(APawn)
ENGINE_CLASS_BODY(UCharacterMovementComponent)
ENGINE_CLASS_BODY(ACharacter)
ENGINE_CLASS_BODY(AController)
ENGINE_CLASS_BODY(APlayerController)
ENGINE_CLASS_BODY(AAIController)
ENGINE_CLASS_BODY(APlayerStart)
ENGINE_CLASS_BODY(AGameStateBase)
ENGINE_CLASS_BODY(AGameModeBase)
ENGINE_CLASS_BODY(AGameMode)
ENGINE_CLASS_BODY(UDataAsset)
ENGINE_CLASS_BODY(UPrimaryDataAsset)
ENGINE_CLASS_BODY(UDataTable)
ENGINE_CLASS_BODY(USaveGame)

static UEngine Engine;
UEngine* GEngine = &Engine;
void UEngine::AddOnScreenDebugMessage(int32, float, FColor, const FString& Text) { Model::Print("[экран] " + Text.ToNarrow()); }

// ---- Subsystems ----

UGameInstance* UGameInstanceSubsystem::GetGameInstance() const { return Cast<UGameInstance>(Outer); }
UObject* UGameInstance::FindSubsystem(UClass* Class) {
    auto& Place = Subsystems[Class];
    if (!Place) {
        Place = Model::CreateObject(Class, this);
        FSubsystemCollectionBase Collection;
        if (auto* Subsystem = Cast<USubsystem>(Place)) Subsystem->Initialize(Collection);
    }
    return Place;
}
void UGameInstance::AddReferencedObjects(FReferenceCollector& Collector) const {
    UObject::AddReferencedObjects(Collector);
    for (const auto& [Class, Subsystem] : Subsystems) Collector.Add(Subsystem);
}

// ---- Input ----

void UInputMappingContext::AddReferencedObjects(FReferenceCollector& Collector) const {
    UObject::AddReferencedObjects(Collector);
    for (const auto& Mapping : Mappings) {
        Collector.Add(static_cast<const UObject*>(Mapping.Action));
        Collector.Add(Mapping.Modifiers);
    }
}
void UEnhancedInputLocalPlayerSubsystem::AddMappingContext(const UInputMappingContext* Context, int32) {
    if (Context && std::ranges::find(Contexts, Context) == Contexts.end()) Contexts.push_back(Context);
}
void UEnhancedInputLocalPlayerSubsystem::AddReferencedObjects(FReferenceCollector& Collector) const {
    UObject::AddReferencedObjects(Collector);
    for (const auto* Context : Contexts) Collector.Add(static_cast<const UObject*>(Context));
}
void ULocalPlayer::AddReferencedObjects(FReferenceCollector& Collector) const {
    UObject::AddReferencedObjects(Collector);
    Collector.Add(Input);
}
void UEnhancedInputComponent::Send(const UInputAction* Action, ETriggerEvent Event, const FInputActionValue& Value) {
    const auto Copy = Bindings;
    for (const auto& Binding : Copy)
        if (Binding.Action == Action && Binding.Event == Event && IsValid(Model::FindLive(Binding.ObjectId))) Binding.Call(Value);
}
void APlayerController::ReadInput(float) {
    auto* Input = Cast<UEnhancedInputComponent>(InputComponent);
    if (!Input || !Player || !Player->Input) return;
    std::vector<std::pair<const UInputAction*, FVector>> Now;
    for (const auto* Context : Player->Input->Contexts)
        for (const auto& Mapping : Context->Mappings) {
            if (std::ranges::find(Pressed, Mapping.Key) == Pressed.end()) continue;
            FVector Value(1, 0, 0);
            for (const auto& Modifier : Mapping.Modifiers) Value = Modifier->Change(Value);
            const auto Place = std::ranges::find(Now, Mapping.Action, &std::pair<const UInputAction*, FVector>::first);
            if (Place == Now.end()) Now.emplace_back(Mapping.Action, Value);
            else Place->second += Value;
        }
    std::erase_if(Now, [](const auto& Item) { return Item.second.IsNearlyZero(); });
    for (const auto& [Action, Value] : Now) {
        if (!Active.contains(Action)) Input->Send(Action, ETriggerEvent::Started, {Value});
        Input->Send(Action, ETriggerEvent::Triggered, {Value});
    }
    const auto Before = std::exchange(Active, {Now.begin(), Now.end()});
    for (const auto& [Action, Value] : Before)
        if (!Active.contains(Action)) Input->Send(Action, ETriggerEvent::Completed, {});
}

// ---- Pawns ----

UClass* APawn::DefaultAIController() { return AAIController::StaticClass(); }
void APawn::SpawnDefaultController() {
    if (Controller || !AIControllerClass.Get()) return;
    if (auto* Mind = GetWorld()->SpawnActor<AController>(AIControllerClass, GetActorLocation(), GetActorRotation())) Mind->Possess(this);
}
void APawn::GetReady(bool bIsPlaced) {
    if (AutoPossessAI == EAutoPossessAI::PlacedInWorldOrSpawned || AutoPossessAI == (bIsPlaced ? EAutoPossessAI::PlacedInWorld : EAutoPossessAI::Spawned)) SpawnDefaultController();
}
APlayerState* APawn::GetPlayerState() const { return Controller ? Controller->PlayerState.Get() : nullptr; }
bool APawn::IsPlayerControlled() const { return Cast<APlayerController>(Controller) != nullptr; }
FRotator APawn::GetControlRotation() const { return Controller ? Controller->GetControlRotation() : FRotator(); }
void APawn::AddControllerYawInput(float Value) {
    if (!Controller) return;
    Controller->SetControlRotation(Controller->GetControlRotation() + FRotator(0, Value, 0));
    if (bUseControllerRotationYaw) SetActorRotation({0, Controller->GetControlRotation().Yaw, 0});
}
void APawn::AddControllerPitchInput(float Value) {
    if (Controller) Controller->SetControlRotation(Controller->GetControlRotation() + FRotator(Value, 0, 0));
}

ACharacter::ACharacter() {
    Capsule = CreateDefaultSubobject<UCapsuleComponent>(TEXT("CollisionCylinder"));
    Capsule->SetCollisionProfileName(TEXT("Pawn"));
    RootComponent = Capsule;
    Mesh = CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("CharacterMesh0"));
    Mesh->SetupAttachment(Capsule);
    Movement = CreateDefaultSubobject<UCharacterMovementComponent>(TEXT("CharMoveComp"));
    bUseControllerRotationYaw = true;
}
void ACharacter::Jump() {
    if (!CanJump()) return;
    Movement->Velocity.Z = Movement->JumpZVelocity;
    Movement->bIsFalling = true;
}
void ACharacter::LaunchCharacter(const FVector& Launch, bool bXYOverride, bool bZOverride) {
    FVector& Velocity = Movement->Velocity;
    Velocity.X = bXYOverride ? Launch.X : Velocity.X + Launch.X;
    Velocity.Y = bXYOverride ? Launch.Y : Velocity.Y + Launch.Y;
    Velocity.Z = bZOverride ? Launch.Z : Velocity.Z + Launch.Z;
    if (Velocity.Z > 0) Movement->bIsFalling = true;
}
void UCharacterMovementComponent::TickComponent(float DeltaTime, ELevelTick, FActorComponentTickFunction*) {
    auto* Character = Cast<ACharacter>(GetOwner());
    if (!Character) return;
    const FVector Input = Character->ConsumeMovementInputVector().GetClampedToMaxSize(1);
    if (bIsDisabled || (!Character->Controller && !bRunPhysicsWithNoController)) return;
    // Simpler than the engine: the speed changes at once, without acceleration.
    if (!bIsFalling) Velocity = FVector(Input.X, Input.Y, 0) * MaxWalkSpeed;
    if (bOrientRotationToMovement && Velocity.Size2D() > 1) Character->SetActorRotation({0, Velocity.Rotation().Yaw, 0});
    if (!Velocity.IsZero()) Character->AddActorWorldOffset(FVector(Velocity.X, Velocity.Y, 0) * DeltaTime, true);
    const double Floor = Character->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
    FVector Place = Character->GetActorLocation();
    if (!bIsFalling && Place.Z > Floor + 1) bIsFalling = true;
    if (!bIsFalling) return;
    Velocity.Z -= 980 * GravityScale * DeltaTime;
    Place.Z += Velocity.Z * DeltaTime;
    if (Place.Z <= Floor) {
        Place.Z = Floor;
        Velocity.Z = 0;
        bIsFalling = false;
        FHitResult Hit;
        Hit.bBlockingHit = true;
        Hit.Location = Hit.ImpactPoint = {Place.X, Place.Y, 0};
        Hit.ImpactNormal = {0, 0, 1};
        Character->SetActorLocation(Place);
        Character->Landed(Hit);
        return;
    }
    Character->SetActorLocation(Place);
}

void AController::Possess(APawn* NewPawn) {
    if (Pawn) UnPossess();
    if (!NewPawn) return;
    if (NewPawn->Controller) NewPawn->Controller->UnPossess();
    Pawn = NewPawn;
    Pawn->Controller = this;
    ControlRotation = Pawn->GetActorRotation();
    Pawn->PossessedBy(this);
    if (auto* Player = Cast<APlayerController>(this)) {
        Player->InputComponent = static_cast<UInputComponent*>(Model::CreateObject(UEnhancedInputComponent::StaticClass(), Pawn));
        Pawn->SetupPlayerInputComponent(Player->InputComponent);
    }
    OnPossess(NewPawn);
}
void AController::UnPossess() {
    if (!Pawn) return;
    APawn* Old = std::exchange(Pawn, nullptr);
    Old->Controller = nullptr;
    Old->UnPossessed();
    if (auto* Player = Cast<APlayerController>(this)) Player->InputComponent = nullptr;
    OnUnPossess();
}
void AController::AddReferencedObjects(FReferenceCollector& Collector) const {
    AActor::AddReferencedObjects(Collector);
    Collector.Add(PlayerState);
    Collector.Add(static_cast<const UObject*>(Pawn));
}
void APlayerController::AddReferencedObjects(FReferenceCollector& Collector) const {
    AController::AddReferencedObjects(Collector);
    Collector.Add(Player);
    Collector.Add(InputComponent);
}

// ---- Rules ----

void AGameModeBase::StartPlay() {
    UWorld* Level = GetWorld();
    FString Error;
    InitGame(TEXT("Level"), TEXT(""), Error);
    Level->GameState = Level->SpawnActor<AGameStateBase>(GameStateClass);
    auto* Player = Level->SpawnActor<APlayerController>(PlayerControllerClass);
    Level->PlayerController = Player;
    Player->Player = NewObject<ULocalPlayer>(Player);
    Player->Player->Input = NewObject<UEnhancedInputLocalPlayerSubsystem>(Player->Player);
    Player->PlayerState = Level->SpawnActor<APlayerState>(PlayerStateClass);
    Level->GameState->PlayerArray.Add(Player->PlayerState);
    PostLogin(Player);
    if (!Player->GetPawn()) RestartPlayer(Player);
}
void AGameModeBase::RestartPlayer(AController* NewPlayer) {
    UWorld* Level = GetWorld();
    FVector Place;
    FRotator Turn;
    for (TActorIterator<APlayerStart> Start(Level); Start; ++Start) Place = Start->GetActorLocation(), Turn = Start->GetActorRotation();
    if (DefaultPawnClass.Get() && DefaultPawnClass->IsChildOf(ACharacter::StaticClass()))
        Place.Z += DefaultPawnClass.GetDefaultObject() ? static_cast<ACharacter*>(DefaultPawnClass.GetDefaultObject())->GetCapsuleComponent()->CapsuleHalfHeight : 0;
    if (APawn* Pawn = Level->SpawnActor<APawn>(DefaultPawnClass, Place, Turn)) NewPlayer->Possess(Pawn);
}

// ---- Data and saving ----

TArray<FName> UDataTable::GetRowNames() const {
    TArray<FName> Names;
    for (const auto& [Name, Row] : Rows) Names.Add(Name);
    return Names;
}

APawn* UGameplayStatics::GetPlayerPawn(const UObject* Context, int32) {
    const APlayerController* Player = Context->GetWorld()->PlayerController;
    return Player ? Player->GetPawn() : nullptr;
}
float UGameplayStatics::ApplyDamage(AActor* Target, float Damage, AController* Instigator, AActor* Causer, TSubclassOf<UDamageType> Type) {
    if (!IsValid(Target) || Damage == 0) return 0;
    return Target->TakeDamage(Damage, FDamageEvent{Type.Get() ? Type : TSubclassOf<UDamageType>(UDamageType::StaticClass())}, Instigator, Causer);
}
bool UGameplayStatics::ApplyRadialDamage(const UObject* Context, float Damage, const FVector& Origin, float Radius, TSubclassOf<UDamageType> Type,
                                         const TArray<AActor*>& Ignored, AActor* Causer, AController* Instigator, bool bFullDamage) {
    bool bHurt = false;
    const auto Copy = Context->GetWorld()->Actors;
    for (AActor* Actor : Copy) {
        if (Ignored.Contains(Actor) || !Actor->FindComponentByClass<UPrimitiveComponent>()) continue;
        const double Distance = FVector::Dist(Actor->GetActorLocation(), Origin);
        if (Distance > Radius) continue;
        ApplyDamage(Actor, bFullDamage ? Damage : Damage * static_cast<float>(1 - Distance / Radius), Instigator, Causer, Type);
        bHurt = true;
    }
    return bHurt;
}
AActor* UGameplayStatics::GetActorOfClass(const UObject* Context, UClass* Class) {
    for (AActor* Actor : Context->GetWorld()->Actors)
        if (Actor->IsA(Class)) return Actor;
    return nullptr;
}
static bool bIsPaused = false;
bool UGameplayStatics::SetGamePaused(const UObject*, bool bPaused) {
    bIsPaused = bPaused;
    return true;
}

namespace {
/** A slot keeps the values of properties, not the object: a field without UPROPERTY is not saved. */
struct FSlot {
    UClass* Class;
    USaveGame* Copy;
};
std::map<std::string, FSlot>& Slots() {
    static std::map<std::string, FSlot> Saved;
    return Saved;
}
USaveGame* CopySave(const USaveGame* From) {
    auto* To = static_cast<USaveGame*>(Model::CreateObject(From->GetClass(), nullptr));
    for (const UClass* Class = From->GetClass(); Class; Class = Class->Super)
        for (const FProperty& Property : Class->Properties)
            if (!Property.bIsTransient) Property.Copy(*From, *To);
    return To;
}
} // namespace
bool UGameplayStatics::SaveGameToSlot(USaveGame* Object, const FString& Slot, int32) {
    if (!Object) return false;
    DeleteGameInSlot(Slot, 0);
    USaveGame* Copy = CopySave(Object);
    Copy->AddToRoot();
    Slots()[Slot.ToNarrow()] = {Object->GetClass(), Copy};
    return true;
}
USaveGame* UGameplayStatics::LoadGameFromSlot(const FString& Slot, int32) {
    const auto Place = Slots().find(Slot.ToNarrow());
    return Place == Slots().end() ? nullptr : CopySave(Place->second.Copy);
}
bool UGameplayStatics::DoesSaveGameExist(const FString& Slot, int32) { return Slots().contains(Slot.ToNarrow()); }
bool UGameplayStatics::DeleteGameInSlot(const FString& Slot, int32) {
    const auto Place = Slots().find(Slot.ToNarrow());
    if (Place == Slots().end()) return false;
    Place->second.Copy->RemoveFromRoot();
    Slots().erase(Place);
    return true;
}

// ---- Lesson ----

void Play(UWorld* World, float Seconds, int32 FramesPerSecond) {
    World->StartPlay();
    const int32 Frames = FMath::RoundToInt(Seconds * FramesPerSecond);
    for (int32 Frame = 0; Frame < Frames; ++Frame)
        if (!bIsPaused) World->Step(1.f / FramesPerSecond);
}
void SetGameMode(UWorld* World, UClass* GameMode, UClass* GameInstance) {
    World->GameInstance = static_cast<UGameInstance*>(Model::CreateObject(GameInstance ? GameInstance : UGameInstance::StaticClass(), nullptr));
    World->GameInstance->World = World;
    World->GameInstance->Init();
    World->GameMode = World->SpawnActor<AGameModeBase>(GameMode);
}
void PressKey(UWorld* World, FKey Key) {
    auto* Player = World->PlayerController;
    if (!Player) return Model::Print("LogInput: Warning: there is no player yet: call SetGameMode and Play first");
    if (std::ranges::find(Player->Pressed, Key) == Player->Pressed.end()) Player->Pressed.push_back(Key);
}
void ReleaseKey(UWorld* World, FKey Key) {
    if (World->PlayerController) std::erase(World->PlayerController->Pressed, Key);
}

void ShowDetails(const UObject* Object) {
    const auto* Actor = Cast<AActor>(Object);
    Model::Print("Details: " + (Actor ? Actor->GetActorNameOrLabel() : Object->GetName()).ToNarrow());
    std::vector<const UClass*> Line;
    for (const UClass* Class = Object->GetClass(); Class; Class = Class->Super) Line.insert(Line.begin(), Class);
    for (const UClass* Class : Line)
        for (const FProperty& Property : Class->Properties) {
            if (Property.Panel == EPropertyPanel::Hidden) continue;
            const std::string Group = Model::Narrow(Property.Category);
            Model::Print("  " + (Group.empty() ? "" : Group + " | ") + Property.Name.ToString().ToNarrow() + " = " +
                         Property.Read(*Object).ToNarrow() + (Property.Panel == EPropertyPanel::Visible ? " (только смотреть)" : ""));
        }
}
static const FProperty* FindEditable(const UClass* Class, const TCHAR* Name) {
    const FProperty* Property = Class->FindProperty(Name);
    if (Property && Property->Panel == EPropertyPanel::Editable) return Property;
    Model::Print("Details: поле " + Model::Narrow(Name) + (Property ? " нельзя менять в редакторе" : " в редакторе не видно"));
    return nullptr;
}
bool SetInDetails(UObject* Object, const TCHAR* Name, const TCHAR* Value) {
    const FProperty* Property = FindEditable(Object->GetClass(), Name);
    if (!Property) return false;
    if (Property->Write(*Object, Value)) return true;
    Model::Print("Details: значение " + Model::Narrow(Value) + " не подходит полю " + Model::Narrow(Name));
    return false;
}
bool SetInDetails(UClass* Class, const TCHAR* Name, const TCHAR* Value) {
    const FProperty* Property = FindEditable(Class, Name);
    if (!Property || !SetInDetails(Class->GetDefaultObject(), Name, Value)) return false;
    Class->Changes.push_back({Property, Value});
    return true;
}

/** The program of a lesson starts here, like the button Play of the editor. */
int main() {
    Model::RegisterClasses();
    auto* World = NewObject<UWorld>();
    World->AddToRoot();
    PlayLevel(World);
    World->StopPlay();
    Slots().clear();
    Model::FreeMemory();
}
