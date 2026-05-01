using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

using System.Security.Claims;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite("Data Source=app.db"));

builder.Services.AddIdentityApiEndpoints<IdentityUser>()
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.AddAuthorization();
builder.Services.AddOpenApi();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}


app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("index.html");

app.UseAuthentication();
app.UseAuthorization();

app.MapOpenApi(); // serve /openapi/v1.json

app.MapGroup("/api").MapIdentityApi<IdentityUser>();

var api = app.MapGroup("/api").RequireAuthorization();

async Task<Todo?> GetUserTodo(Guid id, ClaimsPrincipal user, AppDbContext db)
{
    var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
    return await db.Todos.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
}

api.MapGet("/todos", async (AppDbContext db, ClaimsPrincipal user) =>
{
    var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
    return await db.Todos.Where(t => t.UserId == userId).ToListAsync();
});

api.MapPost("/todos", async (TodoCreate input, AppDbContext db, ClaimsPrincipal user) =>
{
    var todo = new Todo
    {
        Title = input.Title,
        IsComplete = input.IsComplete,
        UserId = user.FindFirstValue(ClaimTypes.NameIdentifier)!
    };

    db.Todos.Add(todo);

    await db.SaveChangesAsync();
    return Results.Created($"/api/todos/{todo.Id}", todo);
});

api.MapPatch("/todos/{id:guid}", async (Guid id, TodoUpdate input, AppDbContext db, ClaimsPrincipal user) =>
{
    var todo = await GetUserTodo(id, user, db);
    if (todo is null) return Results.NotFound();

    todo.Title = input.Title ?? todo.Title;
    todo.IsComplete = input.IsComplete ?? todo.IsComplete;

    await db.SaveChangesAsync();
    return Results.Ok(todo);
});

api.MapDelete("/todos/{id:guid}", async (Guid id, AppDbContext db, ClaimsPrincipal user) =>
{
    var todo = await GetUserTodo(id, user, db);
    if (todo is null) return Results.NotFound();

    db.Todos.Remove(todo);

    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

public class Todo
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string Title { get; set; } = string.Empty;
    public bool IsComplete { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string UserId { get; set; } = string.Empty;
}

public class TodoUpdate
{
    public string? Title { get; set; }
    public bool? IsComplete { get; set; }
}

public class TodoCreate
{
    public required string Title { get; set; }
    public bool IsComplete { get; set; }
}

public class AppDbContext : IdentityDbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }
    public DbSet<Todo> Todos { get; set; } = null!;
}
