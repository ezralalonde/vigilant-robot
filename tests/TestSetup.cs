using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

public class TodoApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"todo_test_{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureServices(services =>
        {
            var descriptor = services.SingleOrDefault(d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
            if (descriptor is not null) services.Remove(descriptor);

            services.AddDbContext<AppDbContext>(options =>
                options.UseSqlite($"Data Source={_dbPath}"));
        });
    }

    public async ValueTask InitializeAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();
    }

    public new async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        foreach (var path in new[] { _dbPath, _dbPath + "-wal", _dbPath + "-shm" })
            if (File.Exists(path)) File.Delete(path);
    }

    public ApiClient CreateApiClient() => new(CreateClient());

    public async Task<ApiClient> CreateAuthenticatedApiClient(string email, string password = "Test1234!")
    {
        var client = CreateApiClient();
        await client.AuthenticateAsync(email, password);
        return client;
    }
}

public class ApiClient
{
    private readonly HttpClient _http;
    private static readonly JsonSerializerOptions JsonOpts = new(JsonSerializerDefaults.Web);

    public ApiClient(HttpClient http) => _http = http;

    public async Task<HttpResponseMessage> PostAsync(string url, object body) =>
        await _http.PostAsJsonAsync(url, body, TestContext.Current.CancellationToken);

    public async Task<HttpResponseMessage> PatchAsync(string url, object body) =>
        await _http.PatchAsJsonAsync(url, body, TestContext.Current.CancellationToken);

    public async Task<HttpResponseMessage> DeleteAsync(string url) =>
        await _http.DeleteAsync(url, TestContext.Current.CancellationToken);

    public async Task<T?> GetAsync<T>(string url) =>
        await _http.GetFromJsonAsync<T>(url, JsonOpts, TestContext.Current.CancellationToken);

    public async Task<JsonElement> ReadAsync(HttpResponseMessage res) =>
        await res.Content.ReadFromJsonAsync<JsonElement>(JsonOpts, TestContext.Current.CancellationToken);

    public async Task AuthenticateAsync(string email, string password = "Test1234!")
    {
        await PostAsync("/api/register", new { email, password });
        var res = await PostAsync("/api/login", new { email, password });
        var body = await ReadAsync(res);
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body.GetProperty("accessToken").GetString()!);
    }

    public async Task<HttpResponseMessage> GetRawAsync(string url) =>
    await _http.GetAsync(url, TestContext.Current.CancellationToken);
}