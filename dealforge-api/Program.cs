using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using DealForge.API.Data;
using EFCore.NamingConventions;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "Connection string 'DefaultConnection' is not configured. Set it with .NET User Secrets or the ConnectionStrings__DefaultConnection environment variable.");
}

builder.Services.AddControllers();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        connectionString).UseSnakeCaseNamingConvention());

builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

// app.UseHttpsRedirection();

app.MapGet("/", () => "API funcionando 😜");

app.MapControllers();

app.Run();