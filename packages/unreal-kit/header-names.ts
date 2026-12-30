/** The headers that a lesson can include. The model is ready as a whole, so each of them only has to exist. */
export const headerNames = `
CoreMinimal.h DrawDebugHelpers.h EngineUtils.h EnhancedInputComponent.h EnhancedInputSubsystems.h EnhancedPlayerInput.h InputAction.h
InputActionValue.h InputMappingContext.h InputModifiers.h TimerManager.h AIController.h
Camera/CameraComponent.h Components/ActorComponent.h Components/BoxComponent.h Components/CapsuleComponent.h
Components/InputComponent.h Components/PointLightComponent.h Components/PrimitiveComponent.h
Components/SceneComponent.h Components/SkeletalMeshComponent.h Components/SphereComponent.h
Components/StaticMeshComponent.h Engine/DamageEvents.h Engine/DataAsset.h Engine/DataTable.h Engine/Engine.h
Engine/GameInstance.h Engine/HitResult.h Engine/LocalPlayer.h Engine/StaticMesh.h Engine/World.h
GameFramework/Actor.h GameFramework/Character.h GameFramework/CharacterMovementComponent.h GameFramework/Controller.h
GameFramework/DamageType.h GameFramework/GameMode.h GameFramework/GameModeBase.h GameFramework/GameStateBase.h
GameFramework/Pawn.h GameFramework/PlayerController.h GameFramework/PlayerStart.h GameFramework/PlayerState.h
GameFramework/SaveGame.h GameFramework/SpringArmComponent.h Kismet/GameplayStatics.h Logging/LogMacros.h
Math/UnrealMathUtility.h Sound/SoundBase.h Subsystems/GameInstanceSubsystem.h Subsystems/WorldSubsystem.h
Templates/SubclassOf.h UObject/Interface.h UObject/NoExportTypes.h UObject/Object.h UObject/ObjectMacros.h
`
    .trim()
    .split(/\s+/);
