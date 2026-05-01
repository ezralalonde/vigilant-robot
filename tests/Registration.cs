using System.Net;

public class RegistrationTests : IClassFixture<TodoApiFactory>
{
    private readonly ApiClient _api;

    public RegistrationTests(TodoApiFactory factory)
    {
        _api = factory.CreateApiClient();
    }

    [Fact]
    public async Task Register_ValidCredentials_Returns200()
    {
        var res = await _api.PostAsync("/api/register", new { email = "user@example.com", password = "Test1234!" });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    [Fact]
    public async Task Register_DuplicateEmail_Returns400()
    {
        var payload = new { email = "dupe@example.com", password = "Test1234!" };
        await _api.PostAsync("/api/register", payload);
        var res = await _api.PostAsync("/api/register", payload);
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Register_InvalidEmail_Returns400()
    {
        var res = await _api.PostAsync("/api/register", new { email = "not-an-email", password = "Test1234!" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Register_EmptyEmail_Returns400()
    {
        var res = await _api.PostAsync("/api/register", new { email = "", password = "Test1234!" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Register_EmptyPassword_Returns400()
    {
        var res = await _api.PostAsync("/api/register", new { email = "user2@example.com", password = "" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Register_NullEmail_Returns400()
    {
        var res = await _api.PostAsync("/api/register", new { password = "Test1234!" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Register_NullPassword_Returns400()
    {
        var res = await _api.PostAsync("/api/register", new { email = "nullpass@example.com" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Register_CaseInsensitiveDuplicateEmail_Returns400()
    {
        await _api.PostAsync("/api/register", new { email = "casetest@example.com", password = "Test1234!" });
        var res = await _api.PostAsync("/api/register", new { email = "CASETEST@EXAMPLE.COM", password = "Test1234!" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }
}