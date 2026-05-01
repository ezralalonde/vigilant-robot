using System.Net;

public class LoginTests : IClassFixture<TodoApiFactory>
{
    private readonly ApiClient _api;

    public LoginTests(TodoApiFactory factory)
    {
        _api = factory.CreateApiClient();
    }

    [Fact]
    public async Task Login_ValidCredentials_Returns200WithToken()
    {
        await _api.PostAsync("/api/register", new { email = "login@example.com", password = "Test1234!" });
        var res = await _api.PostAsync("/api/login", new { email = "login@example.com", password = "Test1234!" });

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var body = await _api.ReadAsync(res);
        Assert.False(string.IsNullOrEmpty(body.GetProperty("accessToken").GetString()));
    }

    [Fact]
    public async Task Login_WrongPassword_Returns401()
    {
        await _api.PostAsync("/api/register", new { email = "wrongpass@example.com", password = "Test1234!" });
        var res = await _api.PostAsync("/api/login", new { email = "wrongpass@example.com", password = "WrongPassword!" });

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Login_UnknownEmail_Returns401()
    {
        var res = await _api.PostAsync("/api/login", new { email = "nobody@example.com", password = "Test1234!" });
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Login_EmptyPassword_Returns401()
    {
        await _api.PostAsync("/api/register", new { email = "emptypass@example.com", password = "Test1234!" });
        var res = await _api.PostAsync("/api/login", new { email = "emptypass@example.com", password = "" });

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }
}