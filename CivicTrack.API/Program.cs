using System.Text;
using CivicTrack.API.Data;
using CivicTrack.API.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

namespace CivicTrack.API
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Database connection
            var connectionString = builder.Configuration
                .GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException(
                    "The DefaultConnection connection string was not found.");

            builder.Services.AddDbContext<AppDbContext>(options =>
                options.UseSqlServer(connectionString));

            // CORS configuration
            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AngularClient", policy =>
                {
                    policy.WithOrigins("http://localhost:4200")
                        .AllowAnyHeader()
                        .AllowAnyMethod();
                });
            });

            // JWT configuration
            var jwtSection = builder.Configuration.GetSection("Jwt");

            var jwtIssuer = jwtSection["Issuer"]
                ?? throw new InvalidOperationException("Jwt:Issuer is missing.");

            var jwtAudience = jwtSection["Audience"]
                ?? throw new InvalidOperationException("Jwt:Audience is missing.");

            var jwtKey = jwtSection["Key"]
                ?? throw new InvalidOperationException("Jwt:Key is missing.");

            builder.Services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme =
                    JwtBearerDefaults.AuthenticationScheme;

                options.DefaultChallengeScheme =
                    JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwtIssuer,

                    ValidateAudience = true,
                    ValidAudience = jwtAudience,

                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(jwtKey)),

                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
            });

            builder.Services.AddAuthorization();

            // Password hashing
            builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

            // Controllers
            builder.Services.AddControllers();
            builder.Services.AddEndpointsApiExplorer();

            // Swagger with JWT Bearer authentication
            builder.Services.AddSwaggerGen(options =>
            {
                options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Name = "Authorization",
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    In = ParameterLocation.Header,
                    Description = "Enter a valid JWT token."
                });

                options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
                {
                    [new OpenApiSecuritySchemeReference("Bearer", document)] = []
                });
            });

            builder.Services.AddOpenApi();

            var app = builder.Build();

            // Seed Admin and Citizen users in Development
            if (app.Environment.IsDevelopment())
            {
                try
                {
                    await SeedDevelopmentUsersAsync(app);
                }
                catch (Exception exception)
                {
                    var logger = app.Services.GetRequiredService<ILogger<Program>>();

                    logger.LogCritical(
                        exception,
                        "Development user seeding failed. The application will not start.");

                    return;
                }
            }

            // Swagger
            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
                app.MapOpenApi();
            }

            app.UseHttpsRedirection();

            app.UseCors("AngularClient");

            // Authentication must come before Authorization
            app.UseAuthentication();
            app.UseAuthorization();

            app.MapControllers();

            await app.RunAsync();
        }

        // Development user seeding
        private static async Task SeedDevelopmentUsersAsync(WebApplication app)
        {
            await using var scope = app.Services.CreateAsyncScope();

            var services = scope.ServiceProvider;

            var configuration = services.GetRequiredService<IConfiguration>();

            var context = services.GetRequiredService<AppDbContext>();

            var passwordHasher =
                services.GetRequiredService<IPasswordHasher<User>>();

            var adminPassword = GetSeedPassword(configuration, "Admin");
            var citizenPassword = GetSeedPassword(configuration, "Citizen");

            var usersAdded = false;

            if (!await context.Users.AnyAsync(user =>
                user.Email == "admin@test.com"))
            {
                var admin = new User
                {
                    Name = "Rajesh Kumar",
                    Email = "admin@test.com",
                    Role = "Admin"
                };

                admin.PasswordHash =
                    passwordHasher.HashPassword(admin, adminPassword);

                context.Users.Add(admin);
                usersAdded = true;
            }

            if (!await context.Users.AnyAsync(user =>
                user.Email == "citizen@test.com"))
            {
                var citizen = new User
                {
                    Name = "Anita Sharma",
                    Email = "citizen@test.com",
                    Role = "Citizen"
                };

                citizen.PasswordHash =
                    passwordHasher.HashPassword(citizen, citizenPassword);

                context.Users.Add(citizen);
                usersAdded = true;
            }

            if (usersAdded)
            {
                await context.SaveChangesAsync();
            }
        }

        // Read passwords from User Secrets
        private static string GetSeedPassword(
            IConfiguration configuration,
            string userType)
        {
            var password = configuration[
                $"SeedUsers:{userType}Password"];

            if (string.IsNullOrWhiteSpace(password))
            {
                throw new InvalidOperationException(
                    $"SeedUsers:{userType}Password is missing.");
            }

            return password;
        }
    }
}
