// An exception that nobody catches would leave the program silently; a terminal prints it and stops the program.
#include <exception>

extern "C" int __real___main_void();

extern "C" int __wrap___main_void() {
    try {
        return __real___main_void();
    } catch (...) {
        std::terminate();
    }
}
