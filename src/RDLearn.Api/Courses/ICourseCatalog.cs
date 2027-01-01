namespace RDLearn.Api.Courses;

public interface ICourseCatalog
{
	Task<CourseContentResult> GetCatalogAsync(CancellationToken cancellationToken);
	Task<CourseContentResult> GetCoursePackageAsync(string courseId, CancellationToken cancellationToken);
	Task<CourseContentResult> GetLessonAsync(string courseId, string lessonId, CancellationToken cancellationToken);
	Task<CourseContentResult> GetExerciseCatalogAsync(CancellationToken cancellationToken);
	Task<CourseContentResult> GetExerciseAsync(string exerciseId, CancellationToken cancellationToken);
	Task<CourseContentResult> GetArticleCatalogAsync(CancellationToken cancellationToken);
	Task<CourseContentResult> GetArticleAsync(string slug, CancellationToken cancellationToken);
}
