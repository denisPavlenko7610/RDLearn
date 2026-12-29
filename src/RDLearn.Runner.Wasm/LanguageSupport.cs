/// <summary>
/// Types of .NET 11 that the C# 15 compiler looks up for <c>union</c> and <c>closed</c>. The site still runs .NET 10,
/// so they are compiled into every program. Remove this file together with the move to .NET 11 (CF-3673).
/// </summary>
internal static class LanguageSupport
{
	public const string Source =
		"""
		#nullable enable
		namespace System.Runtime.CompilerServices;

		[global::System.AttributeUsage(global::System.AttributeTargets.Class | global::System.AttributeTargets.Struct)]
		internal sealed class UnionAttribute : global::System.Attribute;

		internal interface IUnion
		{
			object? Value { get; }
		}

		[global::System.AttributeUsage(global::System.AttributeTargets.Class)]
		internal sealed class IsClosedTypeAttribute : global::System.Attribute;
		""";
}
