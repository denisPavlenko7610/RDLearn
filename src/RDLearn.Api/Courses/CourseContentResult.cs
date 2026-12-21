namespace RDLearn.Api.Courses;

public sealed record CourseContentResult(Stream? Content, CourseContentError? Error)
{
	public static CourseContentResult Success(Stream content) => new(content, null);

	public static CourseContentResult Failure(CourseContentError error) => new(null, error);
}