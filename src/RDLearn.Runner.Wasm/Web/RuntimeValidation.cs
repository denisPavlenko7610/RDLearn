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

	public bool TryGetValidatableParameterInfo(ParameterInfo parameterInfo, [NotNullWhen(true)] out IValidatableParameterInfo? validatableInfo)
	{
		validatableInfo = TryGetValidatableTypeInfo(parameterInfo.ParameterType, out var rules) ? (Rules)rules : null;
		return validatableInfo != null;
	}

	public bool TryGetValidatableTypeInfo(Type type, [NotNullWhen(true)] out IValidatableTypeInfo? validatableInfo)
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

	private abstract class Rule : IValidatablePropertyInfo
	{
		public abstract void Validate(object? value, ValidateContext context);

		public Task ValidateAsync(object? value, ValidateContext context, CancellationToken cancellationToken)
		{
			cancellationToken.ThrowIfCancellationRequested();
			Validate(value, context);
			return Task.CompletedTask;
		}

		protected static void Check(object owner, object? value, string name, string display, string path,
			IEnumerable<ValidationAttribute> attributes, ValidateContext context)
		{
			var validation = new ValidationContext(owner, context.ServiceProvider, null) { MemberName = name, DisplayName = display };
			var results = new List<ValidationResult>();
			Validator.TryValidateValue(value, validation, results, attributes);
			foreach (var result in results)
				context.AddValidationError(new ValidationError { Name = name, Path = path, Container = owner, ErrorMessage = result.ErrorMessage ?? display });
		}
	}

	private sealed class Rules(Type type, Member[] members) : Rule, IValidatableTypeInfo, IValidatableParameterInfo
	{
		public override void Validate(object? value, ValidateContext context)
		{
			if (value is null) return;
			foreach (var member in members) member.Validate(value, context);
			if (value is IValidatableObject model)
			{
				foreach (var result in model.Validate(new ValidationContext(value, context.ServiceProvider, null)))
				foreach (var name in result.MemberNames.DefaultIfEmpty(string.Empty))
					context.AddValidationError(new ValidationError { Name = name, Path = name, Container = value, ErrorMessage = result.ErrorMessage ?? name });
			}
			Check(value, value, type.Name, type.Name, context.CurrentValidationPath, type.GetCustomAttributes<ValidationAttribute>(), context);
		}

		public bool TryFindProperty(string name, ValidationOptions options, [NotNullWhen(true)] out IValidatablePropertyInfo? property)
		{
			property = members.FirstOrDefault(member => member.Name == name);
			return property != null;
		}
	}

	private sealed class Member(Type owner, PropertyInfo property, ParameterInfo? parameter) : Rule
	{
		public string Name => property.Name;
		private readonly ValidationAttribute[] _attributes =
		[
			.. property.GetCustomAttributes<ValidationAttribute>(), .. parameter?.GetCustomAttributes<ValidationAttribute>() ?? []
		];

		public override void Validate(object? value, ValidateContext context)
		{
			if (!owner.IsInstanceOfType(value) || _attributes.Length == 0) return;
			string path = string.IsNullOrEmpty(context.CurrentValidationPath) ? Name : $"{context.CurrentValidationPath}.{Name}";
			Check(value, property.GetValue(value), Name, property.GetCustomAttribute<DisplayAttribute>()?.GetName() ?? Name, path, _attributes, context);
		}
	}
}
