#pragma warning disable ASP0029 // The resolvers are open for extension but still marked as experimental.
using System.ComponentModel.DataAnnotations;
using System.Diagnostics.CodeAnalysis;
using System.Reflection;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Validation;

/// <summary>
/// The SDK writes the rules for AddValidation() while it builds a project. A lesson is compiled without the SDK, so this
/// class reads the same attributes when the program runs.
/// </summary>
internal sealed class RuntimeValidation : IValidatableInfoResolver
{
	/// <summary>Validation stays off unless the learner's program asked for it.</summary>
	public static void Add(IServiceCollection services)
	{
		if (services.Any(service => service.ServiceType == typeof(IConfigureOptions<ValidationOptions>)))
		{
			services.Configure<ValidationOptions>(options => options.Resolvers.Add(new RuntimeValidation()));
		}
	}

	public bool TryGetValidatableParameterInfo(ParameterInfo parameterInfo, [NotNullWhen(true)] out IValidatableInfo? validatableInfo)
	{
		validatableInfo = null;
		return false;
	}

	public bool TryGetValidatableTypeInfo(Type type, [NotNullWhen(true)] out IValidatableInfo? validatableInfo)
	{
		validatableInfo = null;
		// The SDK skips the types that its code cannot see.
		if (!type.IsVisible || type.IsPrimitive || type.Namespace?.StartsWith("System") == true)
		{
			return false;
		}

		ParameterInfo[] parameters = type.GetConstructors().SelectMany(constructor => constructor.GetParameters()).ToArray();
		Member[] members =
		[
			.. type.GetProperties(BindingFlags.Instance | BindingFlags.Public)
				.Where(property => property.GetIndexParameters().Length == 0)
				.Select(property => new Member(type, property, parameters.FirstOrDefault(parameter => parameter.Name == property.Name)))
		];
		validatableInfo = new Rules(type, members);
		return true;
	}

	private sealed class Rules(Type type, IReadOnlyList<ValidatablePropertyInfo> members) : ValidatableTypeInfo(type, members)
	{
		private readonly ValidationAttribute[] _attributes = [.. type.GetCustomAttributes<ValidationAttribute>()];
		protected override ValidationAttribute[] GetValidationAttributes() => _attributes;
	}

	private sealed class Member(Type owner, PropertyInfo property, ParameterInfo? parameter)
		: ValidatablePropertyInfo(owner, property.PropertyType, property.Name, property.GetCustomAttribute<DisplayAttribute>()?.Name ?? property.Name)
	{
		/// <summary>In a record the attributes stand at the parameter.</summary>
		private readonly ValidationAttribute[] _attributes =
		[
			.. property.GetCustomAttributes<ValidationAttribute>(), .. parameter?.GetCustomAttributes<ValidationAttribute>() ?? []
		];

		protected override ValidationAttribute[] GetValidationAttributes() => _attributes;
	}
}
