using System.Text.Json;

namespace RDLearn.Api.Courses;

public sealed class CourseCatalog(ICourseContentSource contentSource) : ICourseCatalog
{
	public async Task<CourseContentResult> GetCatalogAsync(CancellationToken cancellationToken)
	{
		var catalog = await contentSource.OpenCatalogAsync(cancellationToken);
		return catalog is not null
			? CourseContentResult.Success(catalog)
			: CourseContentResult.Failure(CourseContentError.CatalogUnavailable);
	}

	public async Task<CourseContentResult> GetCoursePackageAsync(
		string requestedCourseId,
		CancellationToken cancellationToken
	)
	{
		var catalog = await contentSource.OpenCatalogAsync(cancellationToken);
		if (catalog is null)
		{
			return CourseContentResult.Failure(CourseContentError.CatalogUnavailable);
		}

		string? courseId = null;
		await using (catalog)
		{
			using var document = await JsonDocument.ParseAsync(catalog, cancellationToken: cancellationToken);
			foreach (var course in document.RootElement.GetProperty("courses").EnumerateArray())
			{
				var candidateId = course.GetProperty("id").GetString();
				if (string.Equals(candidateId, requestedCourseId, StringComparison.Ordinal))
				{
					courseId = candidateId;
					break;
				}
			}
		}

		if (courseId is null)
		{
			return CourseContentResult.Failure(CourseContentError.CourseNotFound);
		}

		var package = await contentSource.OpenCoursePackageAsync(courseId, cancellationToken);
		return package is not null
			? CourseContentResult.Success(package)
			: CourseContentResult.Failure(CourseContentError.PackageUnavailable);
	}

	public async Task<CourseContentResult> GetLessonAsync(
		string courseId,
		string lessonId,
		CancellationToken cancellationToken
	)
	{
		var lesson = await contentSource.OpenLessonAsync(courseId, lessonId, cancellationToken);
		return lesson is not null
			? CourseContentResult.Success(lesson)
			: CourseContentResult.Failure(CourseContentError.LessonNotFound);
	}

	public async Task<CourseContentResult> GetExerciseCatalogAsync(CancellationToken cancellationToken)
	{
		var catalog = await contentSource.OpenExerciseCatalogAsync(cancellationToken);
		return catalog is not null
			? CourseContentResult.Success(catalog)
			: CourseContentResult.Failure(CourseContentError.ExerciseCatalogUnavailable);
	}

	public async Task<CourseContentResult> GetExerciseAsync(
		string exerciseId,
		CancellationToken cancellationToken
	)
	{
		var exercise = await contentSource.OpenExerciseAsync(exerciseId, cancellationToken);
		return exercise is not null
			? CourseContentResult.Success(exercise)
			: CourseContentResult.Failure(CourseContentError.ExerciseNotFound);
	}
}
