// Course packages under content/courses, in the order the site lists them. The first one is the default course.
export const courseDirectories = ["csharp/basic", "csharp/junior", "csharp/intermediate", "python/basics", "ai-agents/basics", "foundations/intro"];
export const csharpCourseDirectories = courseDirectories.filter((directory) => directory.startsWith("csharp/"));
export const pythonCourseDirectories = courseDirectories.filter((directory) => !directory.startsWith("csharp/"));
