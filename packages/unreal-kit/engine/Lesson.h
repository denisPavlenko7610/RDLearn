// What a lesson does in place of the editor and the player.
#pragma once
#include "Game.h"

/** Lets the game run: the first call starts it. */
void Play(UWorld* World, float Seconds, int32 FramesPerSecond = 10);

/** Chooses the rules of the level, like the field GameMode Override in World Settings. */
void SetGameMode(UWorld* World, UClass* GameMode, UClass* GameInstance = nullptr);

void PressKey(UWorld* World, FKey Key);
void ReleaseKey(UWorld* World, FKey Key);

/** Prints what the Details panel shows for the object. */
void ShowDetails(const UObject* Object);
/** Types a value into the Details panel: of one object, or of the defaults of a class. */
bool SetInDetails(UObject* Object, const TCHAR* Property, const TCHAR* Value);
bool SetInDetails(UClass* Class, const TCHAR* Property, const TCHAR* Value);

/** Gives an event its Blueprint version. */
template <typename T> void InBlueprint(const TCHAR* Event, std::function<void(T*)> Code) {
    T::StaticClass()->Blueprint[Model::Narrow(Event)] = [Code](UObject* Object) { Code(static_cast<T*>(Object)); };
}

/** The lesson writes it: puts the actors on the level and plays. */
void PlayLevel(UWorld* World);
