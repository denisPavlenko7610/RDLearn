// std::format for every program at once: see useReadyFormat in toolkit.ts.
#define _LIBCPP_BUILDING_LIBRARY
#include <format>

_LIBCPP_BEGIN_NAMESPACE_STD
string __rdlearn_vformat(string_view text, format_args arguments);
string __rdlearn_vformat(string_view text, format_args arguments) { return std::vformat(text, arguments); }
_LIBCPP_END_NAMESPACE_STD
