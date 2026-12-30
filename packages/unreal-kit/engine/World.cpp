#include "World.h"
#include "Game.h"
#include "Model.h"

ENGINE_CLASS_BODY(UDamageType)
ENGINE_CLASS_BODY(UActorComponent)
ENGINE_CLASS_BODY(USceneComponent)
ENGINE_CLASS_BODY(UPrimitiveComponent)
ENGINE_CLASS_BODY(UStaticMesh)
ENGINE_CLASS_BODY(UMaterialInterface)
ENGINE_CLASS_BODY(USoundBase)
ENGINE_CLASS_BODY(UStaticMeshComponent)
ENGINE_CLASS_BODY(USkeletalMeshComponent)
ENGINE_CLASS_BODY(UShapeComponent)
ENGINE_CLASS_BODY(USphereComponent)
ENGINE_CLASS_BODY(UBoxComponent)
ENGINE_CLASS_BODY(UCapsuleComponent)
ENGINE_CLASS_BODY(USpringArmComponent)
ENGINE_CLASS_BODY(UCameraComponent)
ENGINE_CLASS_BODY(UPointLightComponent)
ENGINE_CLASS_BODY(AActor)
ENGINE_CLASS_BODY(UWorld)

// ---- Components ----

AActor* UActorComponent::GetOwner() const {
    for (UObject* Object = Outer; Object; Object = Object->Outer)
        if (AActor* Actor = Cast<AActor>(Object)) return Actor;
    return nullptr;
}
void UActorComponent::RegisterComponent() {
    AActor* Actor = GetOwner();
    if (!Actor) return;
    if (std::ranges::find(Actor->Parts, this) == Actor->Parts.end()) Actor->Parts.push_back(this);
    if (Actor->HasActorBegunPlay() && !bHasBegunPlay) {
        bHasBegunPlay = true;
        BeginPlay();
    }
}
void UActorComponent::DestroyComponent() {
    if (bIsGarbage) return;
    if (bHasBegunPlay) EndPlay(EEndPlayReason::Destroyed);
    bIsGarbage = true;
    if (AActor* Actor = GetOwner()) std::erase(Actor->Parts, this);
}

void USceneComponent::SetupAttachment(USceneComponent* Parent, FName) {
    if (Parent == this) Model::Print("LogActorComponent: Warning: Cannot attach a component to itself.");
    else AttachParent = Parent;
}
void USceneComponent::AttachToComponent(USceneComponent* Parent, const FAttachmentTransformRules& Rules, FName) {
    const FVector Location = GetComponentLocation();
    const FRotator Rotation = GetComponentRotation();
    AttachParent = Parent;
    if (Rules.bKeepsWorld) {
        SetWorldRotation(Rotation);
        SetWorldLocation(Location);
    } else {
        RelativeLocation = FVector();
        RelativeRotation = FRotator();
        Moved();
    }
}
FVector USceneComponent::GetComponentLocation() const {
    return AttachParent ? AttachParent->GetComponentTransform().TransformPosition(RelativeLocation) : RelativeLocation;
}
FRotator USceneComponent::GetComponentRotation() const {
    return AttachParent ? AttachParent->GetComponentRotation() + RelativeRotation : RelativeRotation;
}
FVector USceneComponent::GetComponentScale() const {
    return AttachParent ? AttachParent->GetComponentScale() * RelativeScale3D : RelativeScale3D;
}
void USceneComponent::SetWorldLocation(const FVector& Value) {
    if (AttachParent) {
        const FVector Local = AttachParent->GetComponentRotation().UnrotateVector(Value - AttachParent->GetComponentLocation());
        const FVector Scale = AttachParent->GetComponentScale();
        RelativeLocation = {Local.X / Scale.X, Local.Y / Scale.Y, Local.Z / Scale.Z};
    } else RelativeLocation = Value;
    Moved();
}
void USceneComponent::SetWorldRotation(const FRotator& Value) {
    RelativeRotation = AttachParent ? Value - AttachParent->GetComponentRotation() : Value;
    Moved();
}
void USceneComponent::Moved() {
    AActor* Actor = GetOwner();
    if (Actor && Actor->HasActorBegunPlay() && Actor->GetWorld()) Actor->GetWorld()->UpdateOverlaps(Actor);
}

UShapeComponent::UShapeComponent() {
    SetCollisionProfileName(u"OverlapAllDynamic");
    bGenerateOverlapEvents = true;
}
void UPrimitiveComponent::SetCollisionProfileName(const FName& Profile) {
    const FString Text = Profile.ToString();
    Collision = Text == u"NoCollision" ? ECollisionEnabled::NoCollision : ECollisionEnabled::QueryAndPhysics;
    Responses.fill(Text.Contains(u"Overlap") || Text == u"Trigger" ? ECR_Overlap : ECR_Block);
    // A trigger is invisible: a ray that looks for visible things flies through it.
    if (Text == u"Trigger" || Text.Contains(u"Overlap")) Responses[ECC_Visibility] = Responses[ECC_Camera] = ECR_Ignore;
    if (Text == u"Pawn") Channel = ECC_Pawn, Responses[ECC_Visibility] = ECR_Ignore;
}
AActor* UPrimitiveComponent::OwnerOf(UPrimitiveComponent* Component) { return Component->GetOwner(); }
bool UPrimitiveComponent::IsOverlappingActor(const AActor* Other) const {
    return std::ranges::any_of(Touching, [&](const auto* Component) { return Component->GetOwner() == Other; });
}

namespace {
bool Touch(const UPrimitiveComponent& A, const UPrimitiveComponent& B) {
    const FVector Between = B.GetComponentLocation() - A.GetComponentLocation();
    const FVector SizeA = A.GetHalfSize(), SizeB = B.GetHalfSize();
    if (A.IsRound() && B.IsRound()) return Between.Size() < SizeA.X + SizeB.X;
    if (A.IsRound() != B.IsRound()) {
        const FVector& Box = A.IsRound() ? SizeB : SizeA;
        const FVector Near(FMath::Clamp(Between.X, -Box.X, Box.X), FMath::Clamp(Between.Y, -Box.Y, Box.Y), FMath::Clamp(Between.Z, -Box.Z, Box.Z));
        return (Between - Near).Size() < (A.IsRound() ? SizeA.X : SizeB.X);
    }
    return std::abs(Between.X) < SizeA.X + SizeB.X && std::abs(Between.Y) < SizeA.Y + SizeB.Y && std::abs(Between.Z) < SizeA.Z + SizeB.Z;
}
bool CanCollide(const UPrimitiveComponent& Component) {
    const AActor* Actor = Component.GetOwner();
    return Actor && !Actor->bIsGarbage && !Component.bIsGarbage && Actor->GetActorEnableCollision() &&
           (Component.Collision == ECollisionEnabled::QueryOnly || Component.Collision == ECollisionEnabled::QueryAndPhysics);
}
/** Two shapes agree on the weaker answer: a block needs both. */
ECollisionResponse Between(const UPrimitiveComponent& A, const UPrimitiveComponent& B) {
    return std::min(A.Responses[B.Channel], B.Responses[A.Channel]);
}
/** Where the way from Start to End enters the box or the ball. */
bool Enter(const UPrimitiveComponent& Target, const FVector& Start, const FVector& End, const FVector& Moving, double& Part, FVector& Normal) {
    const FVector From = Start - Target.GetComponentLocation(), Way = End - Start;
    if (Target.IsRound() && Moving.IsZero()) {
        const double Radius = Target.GetHalfSize().X;
        const double A = Way.SizeSquared(), B = From.Dot(Way), C = From.SizeSquared() - Radius * Radius;
        const double D = B * B - A * C;
        if (A == 0 || D < 0) return false;
        Part = (-B - std::sqrt(D)) / A;
        Normal = (From + Way * Part).GetSafeNormal();
        return Part >= 0 && Part <= 1;
    }
    const FVector Size = Target.GetHalfSize() + Moving;
    const double Starts[] = {From.X, From.Y, From.Z}, Ways[] = {Way.X, Way.Y, Way.Z}, Sizes[] = {Size.X, Size.Y, Size.Z};
    double Near = -1, Far = 2;
    int Axis = -1;
    for (int Index = 0; Index < 3; ++Index) {
        if (Ways[Index] == 0) {
            if (std::abs(Starts[Index]) >= Sizes[Index]) return false;
            continue;
        }
        const double Side = Ways[Index] > 0 ? 1 : -1;
        const double In = (-Side * Sizes[Index] - Starts[Index]) / Ways[Index], Out = (Side * Sizes[Index] - Starts[Index]) / Ways[Index];
        if (In > Near) Near = In, Axis = Index;
        Far = std::min(Far, Out);
    }
    if (Axis < 0 || Near > Far || Near < 0 || Near > 1) return false;
    Part = Near;
    Normal = FVector(Axis == 0 ? (Ways[0] > 0 ? -1 : 1) : 0, Axis == 1 ? (Ways[1] > 0 ? -1 : 1) : 0, Axis == 2 ? (Ways[2] > 0 ? -1 : 1) : 0);
    return true;
}
bool FindFirst(const UWorld& World, FHitResult& Hit, const FVector& Start, const FVector& End, const FVector& Moving,
               const std::vector<const AActor*>& Ignored, const std::function<bool(const UPrimitiveComponent&)>& Blocks) {
    Hit = {};
    double Best = 2;
    for (AActor* Actor : World.Actors) {
        if (std::ranges::find(Ignored, Actor) != Ignored.end()) continue;
        for (UActorComponent* Part : Actor->AllComponents()) {
            auto* Component = Cast<UPrimitiveComponent>(Part);
            double Place = 0;
            FVector Normal;
            if (!Component || !CanCollide(*Component) || !Blocks(*Component) || !Enter(*Component, Start, End, Moving, Place, Normal) || Place >= Best) continue;
            Best = Place;
            Hit.bBlockingHit = true;
            Hit.Actor = Actor;
            Hit.Component = Component;
            Hit.ImpactNormal = Normal;
        }
    }
    if (!Hit.bBlockingHit) return false;
    Hit.Time = static_cast<float>(Best);
    Hit.Location = Hit.ImpactPoint = Start + (End - Start) * Best;
    Hit.Distance = static_cast<float>((Hit.Location - Start).Size());
    return true;
}
} // namespace

// ---- Timers ----

void FTimerManager::Set(FTimerHandle& Handle, const UObject* Object, std::function<void()> Call, float Rate, bool bLoop, float FirstDelay) {
    ClearTimer(Handle);
    if (Rate <= 0) return;
    Handle.Number = ++LastNumber;
    Timers.push_back({Handle.Number, Object ? Object->Id : 0, std::move(Call), Rate, FirstDelay >= 0 ? FirstDelay : Rate, bLoop});
}
const FTimerManager::FTimer* FTimerManager::Find(const FTimerHandle& Handle) const {
    const auto Place = std::ranges::find(Timers, Handle.Number, &FTimer::Number);
    return Place == Timers.end() ? nullptr : &*Place;
}
void FTimerManager::ClearTimer(FTimerHandle& Handle) {
    std::erase_if(Timers, [&](const FTimer& Timer) { return Timer.Number == Handle.Number; });
    Handle.Invalidate();
}
void FTimerManager::ClearAllTimersForObject(const UObject* Object) {
    std::erase_if(Timers, [&](const FTimer& Timer) { return Timer.ObjectId == Object->Id; });
}
void FTimerManager::PauseTimer(const FTimerHandle& Handle) {
    if (auto* Timer = const_cast<FTimer*>(Find(Handle))) Timer->bPaused = true;
}
void FTimerManager::UnPauseTimer(const FTimerHandle& Handle) {
    if (auto* Timer = const_cast<FTimer*>(Find(Handle))) Timer->bPaused = false;
}
bool FTimerManager::IsTimerActive(const FTimerHandle& Handle) const {
    const FTimer* Timer = Find(Handle);
    return Timer && !Timer->bPaused;
}
float FTimerManager::GetTimerRemaining(const FTimerHandle& Handle) const {
    const FTimer* Timer = Find(Handle);
    return Timer ? static_cast<float>(Timer->Left) : -1;
}
float FTimerManager::GetTimerElapsed(const FTimerHandle& Handle) const {
    const FTimer* Timer = Find(Handle);
    return Timer ? static_cast<float>(Timer->Rate - Timer->Left) : -1;
}
void FTimerManager::Tick(double DeltaTime) {
    std::vector<int32> Numbers;
    for (FTimer& Timer : Timers) {
        if (Timer.bPaused) continue;
        Timer.Left -= DeltaTime;
        Numbers.push_back(Timer.Number);
    }
    // A handler can add and remove timers, so every step looks for its timer again.
    constexpr double Tolerance = 1e-5;
    for (const int32 Number : Numbers) {
        for (;;) {
            const auto Place = std::ranges::find(Timers, Number, &FTimer::Number);
            if (Place == Timers.end() || Place->Left > Tolerance) break;
            const auto Call = Place->Call;
            const UObject* Object = Place->ObjectId ? Model::FindLive(Place->ObjectId) : nullptr;
            const bool bCanCall = !Place->ObjectId || IsValid(Object);
            if (Place->bLoop && bCanCall) Place->Left += Place->Rate;
            else Timers.erase(Place);
            if (bCanCall) Call();
        }
    }
}

// ---- Actors ----

std::vector<UActorComponent*> AActor::AllComponents() const {
    std::vector<UActorComponent*> Result;
    for (UObject* Part : Parts)
        if (auto* Component = Cast<UActorComponent>(Part)) Result.push_back(Component);
    return Result;
}
FTimerManager& AActor::GetWorldTimerManager() const {
    if (!World) Model::Fail("GetWorldTimerManager: the actor has no world yet. A constructor is too early, use BeginPlay");
    return World->GetTimerManager();
}
UGameInstance* AActor::GetGameInstance() const { return World ? World->GameInstance : nullptr; }
AController* AActor::GetInstigatorController() const { return Instigator ? Instigator->GetController() : nullptr; }
void AActor::AddReferencedObjects(FReferenceCollector& Collector) const {
    UObject::AddReferencedObjects(Collector);
    Collector.Add(Owner);
    Collector.Add(static_cast<const UObject*>(Instigator));
}
float AActor::TakeDamage(float DamageAmount, const FDamageEvent& DamageEvent, AController* EventInstigator, AActor* DamageCauser) {
    if (DamageAmount != 0) OnTakeAnyDamage.Broadcast(this, DamageAmount, DamageEvent.DamageTypeClass.GetDefaultObject(), EventInstigator, DamageCauser);
    return DamageAmount;
}
bool AActor::SetActorLocation(const FVector& Location, bool bSweep, FHitResult* Hit) {
    if (!RootComponent) return false;
    FVector Target = Location;
    FHitResult Found;
    auto* Shape = Cast<UPrimitiveComponent>(RootComponent.Get());
    if (bSweep && Shape && World && CanCollide(*Shape)) {
        const FVector Start = GetActorLocation();
        const auto Blocks = [&](const UPrimitiveComponent& Other) { return Between(*Shape, Other) == ECR_Block; };
        if (FindFirst(*World, Found, Start, Location, Shape->GetHalfSize(), {this}, Blocks)) {
            Target = Found.Location;
            Shape->OnComponentHit.Broadcast(Shape, Found.Actor, Found.Component, Found.ImpactNormal, Found);
            Found.Component->OnComponentHit.Broadcast(Found.Component, this, Shape, -Found.ImpactNormal, Found);
        }
    }
    if (Hit) *Hit = Found;
    RootComponent->SetWorldLocation(Target);
    return true;
}
bool AActor::SetActorRotation(const FRotator& Rotation) {
    if (!RootComponent) return false;
    RootComponent->SetWorldRotation(Rotation);
    return true;
}
bool AActor::SetActorLocationAndRotation(const FVector& Location, const FRotator& Rotation) {
    return SetActorRotation(Rotation) && SetActorLocation(Location);
}
void AActor::SetActorScale3D(const FVector& Scale) {
    if (RootComponent) RootComponent->SetRelativeScale3D(Scale);
}
void AActor::SetLifeSpan(float Seconds) {
    GetWorldTimerManager().SetTimer(LifeTimer, [this] { Destroy(); }, Seconds);
}
void AActor::StartPlay() {
    if (bHasBegunPlay) return;
    bHasBegunPlay = true;
    for (UActorComponent* Component : AllComponents())
        if (!Component->bHasBegunPlay) Component->bHasBegunPlay = true, Component->BeginPlay();
    BeginPlay();
    if (!bIsGarbage) World->UpdateOverlaps(this);
}
void AActor::StopPlay(EEndPlayReason::Type Reason) {
    if (!bHasBegunPlay) return;
    bHasBegunPlay = false;
    EndPlay(Reason);
    for (UActorComponent* Component : AllComponents())
        if (Component->bHasBegunPlay) Component->bHasBegunPlay = false, Component->EndPlay(Reason);
    World->GetTimerManager().ClearAllTimersForObject(this);
}
bool AActor::Destroy() {
    if (bIsGarbage) return false;
    if (!World) return false;
    for (UActorComponent* Component : AllComponents()) {
        auto* Shape = Cast<UPrimitiveComponent>(Component);
        if (!Shape) continue;
        const auto Others = Shape->Touching;
        Shape->Touching.clear();
        for (UPrimitiveComponent* Other : Others) {
            std::erase(Other->Touching, Shape);
            Other->OnComponentEndOverlap.Broadcast(Other, this, Shape, 0);
            if (AActor* Actor = Other->GetOwner()) Actor->NotifyActorEndOverlap(this);
        }
    }
    OnDestroyed.Broadcast(this);
    Destroyed();
    StopPlay(EEndPlayReason::Destroyed);
    World->GetTimerManager().ClearTimer(LifeTimer);
    bIsGarbage = true;
    std::erase(World->Actors, this);
    return true;
}

// ---- World ----

AActor* UWorld::Spawn(UClass* Class, const FVector& Location, const FRotator& Rotation, const FActorSpawnParameters& Parameters) {
    if (!Class) {
        Model::Print("LogSpawn: Warning: SpawnActor failed because no class was specified");
        return nullptr;
    }
    auto* Actor = Cast<AActor>(Model::CreateObject(Class, this, Parameters.Name));
    if (!Actor) return nullptr;
    Actor->World = this;
    Actor->Owner = Parameters.Owner;
    Actor->Instigator = Parameters.Instigator;
    if (!Actor->RootComponent)
        for (UActorComponent* Component : Actor->AllComponents())
            if (auto* Scene = Cast<USceneComponent>(Component); Scene && !Scene->AttachParent) {
                Actor->RootComponent = Scene;
                break;
            }
    if (Actor->RootComponent) {
        Actor->RootComponent->RelativeLocation += Location;
        Actor->RootComponent->RelativeRotation += Rotation;
    }
    Actors.push_back(Actor);
    Actor->PostInitializeComponents();
    Actor->OnConstruction(Actor->GetActorTransform());
    if (bHasBegunPlay) Actor->GetReady(false), Actor->StartPlay();
    return Actor;
}
void UWorld::StartPlay() {
    if (bHasBegunPlay) return;
    const auto Placed = Actors;
    for (AActor* Actor : Placed) Actor->GetReady(true);
    // The player and the body are made first, and only then everybody begins to play.
    if (GameMode) GameMode->StartPlay();
    bHasBegunPlay = true;
    const auto Copy = Actors;
    for (AActor* Actor : Copy)
        if (!Actor->bIsGarbage) Actor->StartPlay();
}
void UWorld::Step(float Seconds) {
    DeltaTime = Seconds;
    Time += Seconds;
    if (PlayerController) PlayerController->ReadInput(Seconds);
    const auto IsTime = [&](FTickFunction& Function, float& Passed) {
        if (!Function.bCanEverTick || !Function.bStartWithTickEnabled || !Function.bIsEnabled) return false;
        Function.Waited += Seconds;
        if (Function.Waited + 1e-6 < Function.TickInterval) return false;
        Passed = static_cast<float>(Function.Waited);
        Function.Waited = 0;
        return true;
    };
    const auto Copy = Actors;
    for (AActor* Actor : Copy) {
        if (Actor->bIsGarbage || !Actor->bHasBegunPlay) continue;
        float Passed = 0;
        for (UActorComponent* Component : Actor->AllComponents())
            if (!Component->bIsGarbage && Component->bIsActive && IsTime(Component->PrimaryComponentTick, Passed))
                Component->TickComponent(Passed, LEVELTICK_All, &Component->PrimaryComponentTick);
        if (!Actor->bIsGarbage && IsTime(Actor->PrimaryActorTick, Passed)) Actor->Tick(Passed);
    }
    Timers.Tick(Seconds);
}
void UWorld::StopPlay() {
    if (!bHasBegunPlay) return;
    const auto Copy = Actors;
    for (AActor* Actor : Copy)
        if (!Actor->bIsGarbage) Actor->StopPlay(EEndPlayReason::EndPlayInEditor);
    bHasBegunPlay = false;
}
void UWorld::AddReferencedObjects(FReferenceCollector& Collector) const {
    UObject::AddReferencedObjects(Collector);
    for (const AActor* Actor : Actors) Collector.Add(Actor);
    Collector.Add(static_cast<const UObject*>(GameInstance));
    for (const auto& [Class, Subsystem] : Subsystems) Collector.Add(Subsystem);
}
void UWorld::UpdateOverlaps(AActor* Actor) {
    if (!bHasBegunPlay) return;
    for (UActorComponent* Part : Actor->AllComponents()) {
        auto* Shape = Cast<UPrimitiveComponent>(Part);
        if (!Shape || !Shape->bGenerateOverlapEvents) continue;
        const auto Others = Actors;
        for (AActor* OtherActor : Others) {
            if (OtherActor == Actor || !OtherActor->bHasBegunPlay) continue;
            for (UActorComponent* OtherPart : OtherActor->AllComponents()) {
                auto* Other = Cast<UPrimitiveComponent>(OtherPart);
                if (!Other || !Other->bGenerateOverlapEvents) continue;
                if (Actor->bIsGarbage || Shape->bIsGarbage) return;
                const bool bTouches = CanCollide(*Shape) && CanCollide(*Other) && Between(*Shape, *Other) != ECR_Ignore && Touch(*Shape, *Other);
                const bool bTouched = std::ranges::find(Shape->Touching, Other) != Shape->Touching.end();
                if (bTouches == bTouched) continue;
                if (bTouches) {
                    Shape->Touching.push_back(Other);
                    Other->Touching.push_back(Shape);
                    const FHitResult Hit;
                    Shape->OnComponentBeginOverlap.Broadcast(Shape, OtherActor, Other, 0, false, Hit);
                    Other->OnComponentBeginOverlap.Broadcast(Other, Actor, Shape, 0, false, Hit);
                    Actor->NotifyActorBeginOverlap(OtherActor);
                    Actor->OnActorBeginOverlap.Broadcast(Actor, OtherActor);
                    OtherActor->NotifyActorBeginOverlap(Actor);
                    OtherActor->OnActorBeginOverlap.Broadcast(OtherActor, Actor);
                } else {
                    std::erase(Shape->Touching, Other);
                    std::erase(Other->Touching, Shape);
                    Shape->OnComponentEndOverlap.Broadcast(Shape, OtherActor, Other, 0);
                    Other->OnComponentEndOverlap.Broadcast(Other, Actor, Shape, 0);
                    Actor->NotifyActorEndOverlap(OtherActor);
                    OtherActor->NotifyActorEndOverlap(Actor);
                }
            }
        }
    }
}
bool UWorld::LineTraceSingleByChannel(FHitResult& Hit, const FVector& Start, const FVector& End, ECollisionChannel Channel, const FCollisionQueryParams& Parameters) const {
    return SweepSingleBySize(Hit, Start, End, FVector(), Channel, Parameters);
}
bool UWorld::SweepSingleBySize(FHitResult& Hit, const FVector& Start, const FVector& End, const FVector& HalfSize, ECollisionChannel Channel, const FCollisionQueryParams& Parameters) const {
    return FindFirst(*this, Hit, Start, End, HalfSize, Parameters.Ignored,
                     [&](const UPrimitiveComponent& Component) { return Component.Responses[Channel] == ECR_Block; });
}
UObject* UWorld::FindSubsystem(UClass* Class) {
    auto& Place = Subsystems[Class];
    if (!Place) {
        Place = Model::CreateObject(Class, this);
        FSubsystemCollectionBase Collection;
        if (auto* Subsystem = Cast<USubsystem>(Place)) Subsystem->Initialize(Collection);
    }
    return Place;
}
