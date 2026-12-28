// Course packages under content/courses, in the order the site lists them. The first one is the default course.
export const courseDirectories = ["csharp/basic", "csharp/junior", "csharp/intermediate", "csharp/advanced", "python/basics", "ai-agents/basics", "foundations/intro", "computer-science/basics"];
export const csharpCourseDirectories = courseDirectories.filter((directory) => /^(csharp|computer-science)\//.test(directory));
export const pythonCourseDirectories = courseDirectories.filter((directory) => !csharpCourseDirectories.includes(directory));
