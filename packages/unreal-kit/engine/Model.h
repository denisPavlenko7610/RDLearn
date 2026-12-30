// What the files of the model share and a lesson does not see.
#pragma once
#include "Object.h"

#define ENGINE_CLASS_BODY(Type)                                                                                        \
    UClass* Type::StaticClass() {                                                                                      \
        static UClass Class(TEXT_OF(Type), Super::StaticClass(), &ConstructObject<Type>);                              \
        return &Class;                                                                                                 \
    }

namespace Model {
/** The engine makes the default object of every class before the game starts. */
void RegisterClasses();
/** Frees everything after the lesson, so the leak check sees only the leaks of the learner. */
void FreeMemory();
} // namespace Model
