using System.Net;
using System.Text.Json;

public class TodoTests : IClassFixture<TodoApiFactory>
{
    private readonly TodoApiFactory _factory;

    public TodoTests(TodoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetTodos_Unauthenticated_Returns401()
    {
        var api = _factory.CreateApiClient();
        var res = await api.GetRawAsync("/api/todos");
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task GetTodos_Empty_ReturnsEmptyArray()
    {
        var api = await _factory.CreateAuthenticatedApiClient("empty@example.com");
        var todos = await api.GetAsync<JsonElement[]>("/api/todos");
        Assert.Empty(todos!);
    }

    [Fact]
    public async Task PostTodo_ValidInput_Returns201()
    {
        var api = await _factory.CreateAuthenticatedApiClient("post@example.com");
        var res = await api.PostAsync("/api/todos", new { title = "Buy milk", isComplete = false });
        Assert.Equal(HttpStatusCode.Created, res.StatusCode);
        var todo = await api.ReadAsync(res);
        Assert.Equal("Buy milk", todo.GetProperty("title").GetString());
    }

    [Fact]
    public async Task PatchTodo_UpdatesTitle()
    {
        var api = await _factory.CreateAuthenticatedApiClient("patch@example.com");
        var created = await api.ReadAsync(await api.PostAsync("/api/todos", new { title = "Old", isComplete = false }));
        var id = created.GetProperty("id").GetString();

        var res = await api.PatchAsync($"/api/todos/{id}", new { title = "New" });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var updated = await api.ReadAsync(res);
        Assert.Equal("New", updated.GetProperty("title").GetString());
    }

    [Fact]
    public async Task DeleteTodo_Returns204()
    {
        var api = await _factory.CreateAuthenticatedApiClient("delete@example.com");
        var created = await api.ReadAsync(await api.PostAsync("/api/todos", new { title = "Bye", isComplete = false }));
        var id = created.GetProperty("id").GetString();

        var res = await api.DeleteAsync($"/api/todos/{id}");
        Assert.Equal(HttpStatusCode.NoContent, res.StatusCode);
    }

    [Fact]
    public async Task DeleteTodo_ReducesCount()
    {
        var api = await _factory.CreateAuthenticatedApiClient("count@example.com");

        await api.PostAsync("/api/todos", new { title = "First", isComplete = false });
        await api.PostAsync("/api/todos", new { title = "Second", isComplete = false });
        var last = await api.ReadAsync(await api.PostAsync("/api/todos", new { title = "Third", isComplete = false }));

        var todos = await api.GetAsync<JsonElement[]>("/api/todos");
        Assert.Equal(3, todos!.Length);

        var id = last.GetProperty("id").GetString();
        await api.DeleteAsync($"/api/todos/{id}");

        var remaining = await api.GetAsync<JsonElement[]>("/api/todos");
        Assert.Equal(2, remaining!.Length);
        Assert.DoesNotContain(remaining, t => t.GetProperty("id").GetString() == id);
    }

    [Fact]
    public async Task TodoIsolation_OtherUserCannotAccess()
    {
        var owner = await _factory.CreateAuthenticatedApiClient("isolation-a@example.com");
        var eve = await _factory.CreateAuthenticatedApiClient("isolation-b@example.com");

        var created = await owner.ReadAsync(await owner.PostAsync("/api/todos", new { title = "Adam's secret", isComplete = false }));
        var secretId = created.GetProperty("id").GetString();

        var patchRes = await eve.PatchAsync($"/api/todos/{secretId}", new { title = "Stolen" });
        Assert.Equal(HttpStatusCode.NotFound, patchRes.StatusCode);

        var deleteRes = await eve.DeleteAsync($"/api/todos/{secretId}");
        Assert.Equal(HttpStatusCode.NotFound, deleteRes.StatusCode);

        var remaining = await owner.GetAsync<JsonElement[]>("/api/todos");
        Assert.Single(remaining!);
        Assert.Equal("Adam's secret", remaining![0].GetProperty("title").GetString());
    }

    [Fact]
    public async Task PatchTodo_MarksComplete_Persists()
    {
        var api = await _factory.CreateAuthenticatedApiClient("complete@example.com");
        var created = await api.ReadAsync(await api.PostAsync("/api/todos", new { title = "Finish me", isComplete = false }));
        var id = created.GetProperty("id").GetString();

        await api.PatchAsync($"/api/todos/{id}", new { isComplete = true });

        var todos = await api.GetAsync<JsonElement[]>("/api/todos");
        var todo = todos!.Single(t => t.GetProperty("id").GetString() == id);
        Assert.True(todo.GetProperty("isComplete").GetBoolean());
    }

    [Fact]
    public async Task PatchTodo_EmptyBody_ChangesNothing()
    {
        var api = await _factory.CreateAuthenticatedApiClient("noop@example.com");
        var created = await api.ReadAsync(await api.PostAsync("/api/todos", new { title = "Unchanged", isComplete = false }));
        var id = created.GetProperty("id").GetString();

        var res = await api.PatchAsync($"/api/todos/{id}", new { });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var updated = await api.ReadAsync(res);
        Assert.Equal("Unchanged", updated.GetProperty("title").GetString());
        Assert.False(updated.GetProperty("isComplete").GetBoolean());
    }

    [Fact]
    public async Task GetTodos_ReturnsOnlyOwnTodos()
    {
        var apiA = await _factory.CreateAuthenticatedApiClient("own-a@example.com");
        var apiB = await _factory.CreateAuthenticatedApiClient("own-b@example.com");

        await apiA.PostAsync("/api/todos", new { title = "A's first", isComplete = false });
        await apiA.PostAsync("/api/todos", new { title = "A's second", isComplete = false });
        await apiB.PostAsync("/api/todos", new { title = "B's first", isComplete = false });

        var todosA = await apiA.GetAsync<JsonElement[]>("/api/todos");
        var todosB = await apiB.GetAsync<JsonElement[]>("/api/todos");

        Assert.Equal(2, todosA!.Length);
        Assert.Single(todosB!);
    }

    [Fact]
    public async Task DeleteTodo_NonExistentId_Returns404()
    {
        var api = await _factory.CreateAuthenticatedApiClient("deletemissing@example.com");
        var res = await api.DeleteAsync($"/api/todos/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
    }
}