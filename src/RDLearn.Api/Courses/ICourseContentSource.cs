namespace RDLearn.Api.Courses;

public interface ICourseContentSource
{
	ValueTask<Stream?> OpenCatalogAsync(CancellationToken cancellationToken);
	ValueTask<Stream?> OpenCoursePackageAsync(string courseId, CancellationToken cancellationToken);
	ValueTask<Stream?> OpenLessonAsync(string courseId, string lessonId, CancellationToken cancellationToken);
	ValueTask<Stream?> OpenExerciseCatalogAsync(CancellationToken cancellationToken);
	ValueTask<Stream?> OpenExerciseAsync(string exerciseId, CancellationToken cancellationToken);
	ValueTask<Stream?> OpenArticleCatalogAsync(CancellationToken cancellationToken);
	ValueTask<Stream?> OpenArticleAsync(string slug, CancellationToken cancellationToken);
}
