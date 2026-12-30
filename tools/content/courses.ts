// Course packages under content/courses, in the order the site lists them. The first one is the default course.
const localPracticeCourseDirectories = ["godot/basics", "unity/basics"];
/** Languages that the checks of .NET run; the other programs of a course have their own checks. */
export const dotnetLanguages = ["csharp", "aspnet"];
export const luaCourseDirectories = ["lua/basics"];
/** JavaScript, TypeScript, SQL, C++ and FastAPI: test:content runs their programs. */
export const scriptCourseDirectories = ["javascript/basics", "typescript/basics", "sql/basics", "postgresql/basics", "foundations/ai-coding", "foundations/system-design", "foundations/web-security", "foundations/message-brokers", "foundations/api-design", "foundations/frontend-testing", "foundations/nodejs", "cpp/basics", "cpp/advanced", "unreal/core", "python/web", "foundations/api-integration", "foundations/web-performance"];
/** HTML, CSS and frameworks: e2e/web-pages.spec.ts draws their pages in a browser. */
export const pageCourseDirectories = ["html-css/basics", "react/basics", "vue/basics", "angular/basics", "foundations/frontend-testing", "foundations/api-integration", "foundations/web-performance"];
/** Their programs in C# are servers: every example and test sends requests to them. A course may have pages too. */
export const aspnetCourseDirectories = ["aspnet/basics", "foundations/api-integration"];
export const courseDirectories = ["csharp/basic", "csharp/junior", "csharp/intermediate", "csharp/advanced", "design-patterns/basics", "algorithms/basics", "python/basics", "python/web", "ai-agents/basics", "foundations/intro", "foundations/command-line", "foundations/git", "foundations/networks", "foundations/systems", "foundations/docker", "foundations/ai-coding", "foundations/system-design", "foundations/web-security", "foundations/message-brokers", "foundations/api-design", "foundations/frontend-testing", "foundations/api-integration", "foundations/web-performance", "foundations/nodejs", "cpp/basics", "cpp/advanced", "unreal/core", "computer-science/basics", "game-math/basics", "game-physics/basics", ...localPracticeCourseDirectories, ...luaCourseDirectories, "html-css/basics", "javascript/basics", "typescript/basics", "react/basics", "vue/basics", "angular/basics", "aspnet/basics", "sql/basics", "postgresql/basics"];
export const csharpCourseDirectories = courseDirectories.filter((directory) => /^(csharp|computer-science|design-patterns|algorithms|game-math|game-physics)\//.test(directory));
/** Their exercises run in the pretend terminal and are checked by content:validate. */
export const terminalCourseDirectories = ["foundations/command-line", "foundations/git", "foundations/networks", "foundations/systems", "foundations/docker"];
export const pythonCourseDirectories = courseDirectories.filter((directory) => !terminalCourseDirectories.includes(directory) && !csharpCourseDirectories.includes(directory) && !aspnetCourseDirectories.includes(directory) && !localPracticeCourseDirectories.includes(directory) && !luaCourseDirectories.includes(directory) && !scriptCourseDirectories.includes(directory) && !pageCourseDirectories.includes(directory));
