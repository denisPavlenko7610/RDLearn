using System.Diagnostics;
using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc.ApplicationParts;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Primitives;

/// <summary>
/// Runs an ASP.NET Core program of a learner without a network: requests come as text and the answers are printed.
/// The browser runner and the checks of the content (tools/content/web-startup) share it, so both print the same.
/// </summary>
public sealed partial class WebLessons : IServer, IObserver<DiagnosticListener>, IObserver<KeyValuePair<string, object?>>
{
	private readonly TaskCompletionSource _started = new(TaskCreationOptions.RunContinuationsAsynchronously);
	private Func<IFeatureCollection, Answer, Task>? _handle;
	private IHost? _host;
	private Assembly? _program;

	public IFeatureCollection Features { get; } = new FeatureCollection();

	private WebLessons()
	{
		Features.Set<IServerAddressesFeature>(new ServerAddressesFeature());
		// Watching appsettings.json needs what the browser does not have.
		Environment.SetEnvironmentVariable("DOTNET_hostBuilder__reloadConfigOnChange", "false");
		Environment.SetEnvironmentVariable("ASPNETCORE_hostBuilder__reloadConfigOnChange", "false");
	}

	/// <summary>Starts the program on the only thread of a browser, sends it the requests and stops it.</summary>
	public static async Task Run(Assembly assembly, Func<Task> program, string requests)
	{
		WebLessons server = new() { _program = assembly };
		using IDisposable subscription = DiagnosticListener.AllListeners.Subscribe(server);
		Task main = server.Start(program);
		await Task.WhenAny(main, server._started.Task);
		// A program that failed before the server started, or that has no server at all.
		if (!server._started.Task.IsCompleted)
		{
			await main;
			return;
		}

		await server.SendAll(requests);
		await server._host!.StopAsync();
		server._host.Dispose();
	}

	/// <summary>Waits for the program that is about to start in this process, sends it the requests and stops it.</summary>
	public static void Attach(string requests)
	{
		WebLessons server = new();
		DiagnosticListener.AllListeners.Subscribe(server);
		_ = Task.Run(async () =>
			{
				await server._started.Task;
				await server.SendAll(requests);
				server._host!.Services.GetRequiredService<IHostApplicationLifetime>().StopApplication();
			}
		);
	}

	private async Task Start(Func<Task> program)
	{
		try
		{
			await program();
		}
		catch (PlatformNotSupportedException) when (_started.Task.IsCompleted)
		{
			// app.Run() blocks the thread, which a browser does not allow. The application itself is ready.
		}
	}

	private async Task SendAll(string requests)
	{
		// Background services start in the thread pool. In a browser it gets its turn only when this thread waits.
		await Task.Delay(30);
		foreach (Match request in RequestLine().Matches(requests.ReplaceLineEndings("\n")))
		{
			await Send(request);
			// The clock of a browser moves by milliseconds, and OutputCache ignores an answer that is zero milliseconds old.
			await Task.Delay(3);
		}
	}

	[GeneratedRegex(@"^(?<method>GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) (?<url>/.*)\n?(?<headers>(?:[\w-]+: .*\n?)*)(?<body>(?:(?!(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) /|#).*\n?)*)", RegexOptions.Multiline)]
	private static partial Regex RequestLine();

	/// <summary>A value of the last answers, such as {{accessToken}}.</summary>
	[GeneratedRegex(@"\{\{(?<name>\w+)\}\}")]
	private static partial Regex Placeholder();

	/// <summary>Tokens are random and long: the first characters are enough to recognize one.</summary>
	[GeneratedRegex(@"(?<start>[\w-]{12})[\w.+/=%-]{38,}")]
	private static partial Regex Token();

	private static readonly string[] Shown =
	[
		"Location", "Set-Cookie", "Retry-After", "WWW-Authenticate", "Allow", "ETag", "Cache-Control",
		"Access-Control-Allow-Origin", "Access-Control-Allow-Methods", "Content-Disposition"
	];

	private static readonly string[] CommonContentTypes = ["application/json", "text/plain"];

	/// <summary>Kept between the requests, as a browser does it.</summary>
	private readonly Dictionary<string, string> _cookies = [];

	private readonly Dictionary<string, string> _values = [];
	private int _count;

	private string Fill(string text) =>
		Placeholder().Replace(text, match => _values.GetValueOrDefault(match.Groups["name"].Value, match.Value));

	/// <summary>Remembers the texts and numbers of a JSON answer for the next requests.</summary>
	private void Remember(string json)
	{
		try
		{
			using JsonDocument document = JsonDocument.Parse(json);
			if (document.RootElement.ValueKind != JsonValueKind.Object)
			{
				return;
			}

			foreach (JsonProperty property in document.RootElement.EnumerateObject())
			{
				if (property.Value.ValueKind is JsonValueKind.String or JsonValueKind.Number)
				{
					_values[property.Name] = property.Value.ToString();
				}
			}
		}
		catch (JsonException)
		{
			// Plain text has no named values.
		}
	}

	private void KeepCookie(string header)
	{
		string[] parts = header.Split(';', 2);
		int equals = parts[0].IndexOf('=');
		string name = parts[0][..equals], value = parts[0][(equals + 1)..];
		if (value.Length == 0 && header.Contains("expires=Thu, 01 Jan 1970"))
		{
			_cookies.Remove(name);
		}
		else
		{
			_cookies[name] = value;
		}
	}

	private async Task Send(Match request)
	{
		string method = request.Groups["method"].Value, url = Fill(request.Groups["url"].Value);
		string body = Fill(request.Groups["body"].Value.Trim());
		int question = url.IndexOf('?');
		HttpRequestFeature input = new()
		{
			Method = method,
			Scheme = "http",
			Protocol = "HTTP/1.1",
			PathBase = "",
			Path = Uri.UnescapeDataString(question < 0 ? url : url[..question]),
			QueryString = question < 0 ? "" : url[question..],
			RawTarget = url
		};
		input.Headers.Host = "localhost";
		foreach (string line in request.Groups["headers"].Value.Split('\n', StringSplitOptions.RemoveEmptyEntries))
		{
			int colon = line.IndexOf(':');
			input.Headers.Append(line[..colon], Fill(line[(colon + 1)..].Trim()));
		}

		if (_cookies.Count > 0)
		{
			input.Headers.Append("Cookie", string.Join("; ", _cookies.Select(cookie => $"{cookie.Key}={cookie.Value}")));
		}

		FeatureCollection features = new();
		if (body.Length > 0)
		{
			byte[] bytes = Encoding.UTF8.GetBytes(body);
			input.Body = new MemoryStream(bytes);
			input.Headers.ContentLength = bytes.Length;
			if (input.Headers.ContentType.Count == 0)
			{
				input.Headers.ContentType = body[0] is '{' or '[' or '"' ? "application/json" : "text/plain";
			}
		}

		features.Set<IHttpRequestBodyDetectionFeature>(new BodyDetection(body.Length > 0));
		Answer answer = new();
		features.Set<IHttpRequestFeature>(input);
		features.Set<IHttpResponseFeature>(answer);
		features.Set<IHttpResponseBodyFeature>(answer);
		if (_count++ > 0)
		{
			Console.WriteLine();
		}

		// Without this the answers with an error would carry a random number.
		features.Set<IHttpRequestIdentifierFeature>(new HttpRequestIdentifierFeature { TraceIdentifier = $"request-{_count}" });

		Console.WriteLine($"{method} {url}");
		try
		{
			await _handle!(features, answer);
		}
		catch (Exception) when (!answer.HasStarted)
		{
			answer.StatusCode = 500;
		}

		Console.WriteLine($"{answer.StatusCode} {ReasonPhrases.GetReasonPhrase(answer.StatusCode)}".TrimEnd());
		foreach (KeyValuePair<string, StringValues> header in answer.Headers)
		{
			bool isShown = header.Key == "Content-Type"
				? !CommonContentTypes.Contains(header.Value.ToString().Split(';')[0])
				: Shown.Contains(header.Key, StringComparer.OrdinalIgnoreCase) || header.Key.StartsWith("X-", StringComparison.OrdinalIgnoreCase);
			foreach (string? value in header.Value)
			{
				if (header.Key == "Set-Cookie")
				{
					KeepCookie(value!);
				}

				// Errors, logins and health checks forbid to store their answer; in a lesson that is only noise.
				if (isShown && !(header.Key == "Cache-Control" && value!.Contains("no-store")))
				{
					Console.WriteLine($"{header.Key}: {Token().Replace(value!, "${start}…")}");
				}
			}
		}

		string text = answer.Text;
		if (text.Length > 0 && method != "HEAD")
		{
			Remember(text);
			Console.WriteLine(Token().Replace(text, "${start}…"));
		}
	}

	Task IServer.StartAsync<TContext>(IHttpApplication<TContext> application, CancellationToken cancellationToken)
	{
		_handle = async (features, answer) =>
		{
			TContext context = application.CreateContext(features);
			try
			{
				await application.ProcessRequestAsync(context);
				await answer.CompleteAsync();
				application.DisposeContext(context, null);
			}
			catch (Exception exception)
			{
				application.DisposeContext(context, exception);
				throw;
			}
		};
		return Task.CompletedTask;
	}

	Task IServer.StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

	void IDisposable.Dispose()
	{
	}

	void IObserver<DiagnosticListener>.OnNext(DiagnosticListener listener)
	{
		if (listener.Name == "Microsoft.Extensions.Hosting")
		{
			listener.Subscribe(this);
		}
	}

	void IObserver<KeyValuePair<string, object?>>.OnNext(KeyValuePair<string, object?> message)
	{
		if (message is { Key: "HostBuilding", Value: IHostBuilder builder })
		{
			builder.ConfigureServices(Replace);
		}
		else if (message is { Key: "HostBuilt", Value: IHost host })
		{
			_host = host;
			host.Services.GetRequiredService<IHostApplicationLifetime>().ApplicationStarted.Register(() => _started.TrySetResult());
		}
	}

	private void Replace(IServiceCollection services)
	{
		services.AddSingleton<IServer>(this);
		services.AddSingleton<IDataProtectionProvider, OpenProtection>();
		foreach (ServiceDescriptor provider in services.Where(service => service.ServiceType == typeof(ILoggerProvider)).ToArray())
		{
			if (provider.ImplementationType?.Namespace?.StartsWith("Microsoft.") == true)
			{
				services.Remove(provider);
			}
		}

		services.AddSingleton(this).AddSingleton<ILoggerProvider, Journal>();
		RuntimeValidation.Add(services);
		// Controllers are searched for in the assembly of the process, which in a browser is the runner and not the program.
		if (_program is not null && services.FirstOrDefault(service => service.ImplementationInstance is ApplicationPartManager) is { } parts)
		{
			((ApplicationPartManager)parts.ImplementationInstance!).ApplicationParts.Add(new AssemblyPart(_program));
		}
	}

	void IObserver<DiagnosticListener>.OnCompleted()
	{
	}

	void IObserver<DiagnosticListener>.OnError(Exception error)
	{
	}

	void IObserver<KeyValuePair<string, object?>>.OnCompleted()
	{
	}

	void IObserver<KeyValuePair<string, object?>>.OnError(Exception error)
	{
	}

	private sealed record BodyDetection(bool CanHaveBody) : IHttpRequestBodyDetectionFeature;

	/// <summary>Keeps the answer; the callbacks run just before the first byte, as a real server does it.</summary>
	private sealed class Answer() : StreamResponseBodyFeature(new MemoryStream()), IHttpResponseFeature
	{
		private readonly Stack<(Func<object, Task> Callback, object State)> _starting = new();
		private readonly Stack<(Func<object, Task> Callback, object State)> _completed = new();

		public int StatusCode { get; set; } = 200;
		public string? ReasonPhrase { get; set; }
		public IHeaderDictionary Headers { get; set; } = new HeaderDictionary();
		public bool HasStarted { get; private set; }
		Stream IHttpResponseFeature.Body { get => Stream; set => throw new NotSupportedException(); }
		public string Text => Encoding.UTF8.GetString(((MemoryStream)Stream).ToArray());

		public void OnStarting(Func<object, Task> callback, object state) => _starting.Push((callback, state));
		public void OnCompleted(Func<object, Task> callback, object state) => _completed.Push((callback, state));

		public override async Task StartAsync(CancellationToken cancellationToken = default)
		{
			if (HasStarted)
			{
				return;
			}

			while (_starting.TryPop(out var item))
			{
				await item.Callback(item.State);
			}

			HasStarted = true;
			await base.StartAsync(cancellationToken);
		}

		public override async Task CompleteAsync()
		{
			await StartAsync();
			await base.CompleteAsync();
			while (_completed.TryPop(out var item))
			{
				await item.Callback(item.State);
			}
		}
	}

	/// <summary>The browser has no AES. A lesson keeps no secrets, so the text is only marked with its purpose.</summary>
	private sealed class OpenProtection(string purpose) : IDataProtector
	{
		public OpenProtection() : this("")
		{
		}

		public IDataProtector CreateProtector(string name) => new OpenProtection($"{purpose}/{name}");
		public byte[] Protect(byte[] plaintext) => [.. Encoding.UTF8.GetBytes(purpose), 0, .. plaintext];

		public byte[] Unprotect(byte[] protectedData)
		{
			int end = Array.IndexOf(protectedData, (byte)0);
			if (end < 0 || Encoding.UTF8.GetString(protectedData, 0, end) != purpose)
			{
				throw new System.Security.Cryptography.CryptographicException("The text was protected for another purpose.");
			}

			return protectedData[(end + 1)..];
		}
	}

	/// <summary>Prints what the learner's code writes to the log, and every error.</summary>
	private sealed class Journal(WebLessons server, IOptions<LoggerFilterOptions> filters) : ILoggerProvider
	{
		private const string Commands = "Microsoft.EntityFrameworkCore.Database.Command";

		public ILogger CreateLogger(string categoryName) => categoryName == Commands && filters.Value.Rules.Any(rule => rule.CategoryName == Commands)
			? new Queries(server)
			: new Lines(categoryName);

		public void Dispose()
		{
		}

		/// <summary>
		/// The SQL that answers a request. A lesson asks for it as a real project does, with a filter of the log;
		/// the SQL that fills the tables before the first request is left out.
		/// </summary>
		private sealed class Queries(WebLessons server) : ILogger
		{
			public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
			public bool IsEnabled(LogLevel level) => server._count > 0 && level == LogLevel.Information;

			public void Log<TState>(LogLevel level, EventId id, TState state, Exception? error, Func<TState, Exception?, string> format)
			{
				if (IsEnabled(level) && format(state, error).Split('\n', 2) is [_, var sql])
				{
					Console.WriteLine("sql: " + sql.ReplaceLineEndings("\n     "));
				}
			}
		}

		private sealed class Lines(string category) : ILogger
		{
			private readonly bool _isOwn = !category.StartsWith("Microsoft.") && !category.StartsWith("System.");

			public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

			// The framework asks for Critical to decide whether every answer gets a random number of its trace.
			public bool IsEnabled(LogLevel level) => _isOwn ? level != LogLevel.None : level == LogLevel.Error;

			public void Log<TState>(LogLevel level, EventId id, TState state, Exception? error, Func<TState, Exception?, string> format)
			{
				if (!IsEnabled(level))
				{
					return;
				}

				string name = level switch
				{
					LogLevel.Trace => "trce",
					LogLevel.Debug => "dbug",
					LogLevel.Information => "info",
					LogLevel.Warning => "warn",
					LogLevel.Error => "fail",
					_ => "crit"
				};
				if (_isOwn)
				{
					Console.WriteLine($"{name}: {format(state, error)}");
				}

				if (error is not null)
				{
					Console.WriteLine($"{(_isOwn ? "     " : name + ":")} {error.GetType().Name}: {error.Message}");
				}
			}
		}
	}
}
