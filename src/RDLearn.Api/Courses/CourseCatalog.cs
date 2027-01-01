using System.Text.Json;

namespace RDLearn.Api.Courses;

public sealed class CourseCatalog(ICourseContentSource contentSource) : ICourseCatalog
{
	public async Task<CourseContentResult> GetCatalogAsync(CancellationToken cancellationToken)
	{
		Stream? catalog = await contentSource.OpenCatalogAsync(cancellationToken);
		return catalog is not null
			? CourseContentResult.Success(catalog)
			: CourseContentResult.Failure(CourseContentError.CatalogUnavailable);
	}

	public async Task<CourseContentResult> GetCoursePackageAsync(
		string requestedCourseId,
		CancellationToken cancellationToken
	)
	{
		Stream? catalog = await contentSource.OpenCatalogAsync(cancellationToken);
		if (catalog is null)
		{
			return CourseContentResult.Failure(CourseContentError.CatalogUnavailable);
		}

		string? courseId = null;
		await using (catalog)
		{
			using JsonDocument document = await JsonDocument.ParseAsync(catalog, cancellationToken: cancellationToken);
			foreach (JsonElement course in document.RootElement.GetProperty("courses").EnumerateArray())
			{
				string? candidateId = course.GetProperty("id").GetString();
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

		Stream? package = await contentSource.OpenCoursePackageAsync(courseId, cancellationToken);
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
		Stream? lesson = await contentSource.OpenLessonAsync(courseId, lessonId, cancellationToken);
		return lesson is not null
			? CourseContentResult.Success(lesson)
			: CourseContentResult.Failure(CourseContentError.LessonNotFound);
	}

	public async Task<CourseContentResult> GetExerciseCatalogAsync(CancellationToken cancellationToken)
	{
		Stream? catalog = await contentSource.OpenExerciseCatalogAsync(cancellationToken);
		return catalog is not null
			? CourseContentResult.Success(catalog)
			: CourseContentResult.Failure(CourseContentError.ExerciseCatalogUnavailable);
	}

	public async Task<CourseContentResult> GetExerciseAsync(
		string exerciseId,
		CancellationToken cancellationToken
	)
	{
		Stream? exercise = await contentSource.OpenExerciseAsync(exerciseId, cancellationToken);
		return exercise is not null
			? CourseContentResult.Success(exercise)
			: CourseContentResult.Failure(CourseContentError.ExerciseNotFound);
	}

	public async Task<CourseContentResult> GetArticleCatalogAsync(CancellationToken cancellationToken)
	{
		Stream? catalog = await contentSource.OpenArticleCatalogAsync(cancellationToken);
		return catalog is not null
			? CourseContentResult.Success(catalog)
			: CourseContentResult.Failure(CourseContentError.ArticleCatalogUnavailable);
	}

	public async Task<CourseContentResult> GetArticleAsync(string slug, CancellationToken cancellationToken)
	{
		Stream? catalog = await contentSource.OpenArticleCatalogAsync(cancellationToken);
		if (catalog is null)
		{
			return CourseContentResult.Failure(CourseContentError.ArticleCatalogUnavailable);
		}

		bool articleIsListed;
		await using (catalog)
		{
			using JsonDocument document = await JsonDocument.ParseAsync(catalog, cancellationToken: cancellationToken);
			articleIsListed = document.RootElement.GetProperty("articles")
				.EnumerateArray()
				.Any(article => string.Equals(article.GetProperty("slug").GetString(), slug, StringComparison.Ordinal));
		}

		if (!articleIsListed)
		{
			return CourseContentResult.Failure(CourseContentError.ArticleNotFound);
		}

		Stream? articleContent = await contentSource.OpenArticleAsync(slug, cancellationToken);
		return articleContent is not null
			? CourseContentResult.Success(articleContent)
			: CourseContentResult.Failure(CourseContentError.ArticleUnavailable);
	}
}