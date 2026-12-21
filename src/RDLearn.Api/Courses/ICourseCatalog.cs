namespace RDLearn.Api.Courses;

public interface ICourseCatalog
{
	Task<CourseContentResult> GetCatalogAsync(CancellationToken cancellationToken);
	Task<CourseContentResult> GetCoursePackageAsync(string courseId, CancellationToken cancellationToken);
}