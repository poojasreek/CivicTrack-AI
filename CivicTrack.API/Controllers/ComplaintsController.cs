
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Text.Json.Serialization;
using CivicTrack.API.Data;
using CivicTrack.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CivicTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ComplaintsController : ControllerBase
    {
        private static readonly string[] AllowedStatuses =
        {
            "Submitted",
            "Under Review",
            "Assigned",
            "In Progress",
            "Resolved",
            "Rejected"
        };

        private readonly AppDbContext _context;

        public ComplaintsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Complaints
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ComplaintResponse>>> GetComplaints()
        {
            if (!User.IsInRole("Admin") && !User.IsInRole("Citizen"))
            {
                return Forbid();
            }

            try
            {
                IQueryable<Complaint> complaintsQuery = _context.Complaints
                    .AsNoTracking()
                    .Include(complaint => complaint.Department)
                    .Include(complaint => complaint.ComplaintStatusHistories);

                if (User.IsInRole("Citizen"))
                {
                    var userId = GetAuthenticatedUserId();

                    if (!userId.HasValue)
                    {
                        return Unauthorized();
                    }

                    complaintsQuery = complaintsQuery
                        .Where(complaint => complaint.UserId == userId.Value);
                }

                var complaints = await complaintsQuery.ToListAsync();

                return Ok(complaints.Select(ToResponse));
            }
            catch (Exception)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to retrieve complaints.");
            }
        }

        // GET: api/Complaints/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ComplaintResponse>> GetComplaint(string id)
        {
            try
            {
                var complaint = await _context.Complaints
                    .AsNoTracking()
                    .Include(item => item.Department)
                    .Include(item => item.ComplaintStatusHistories)
                    .FirstOrDefaultAsync(item => item.Id == id);

                if (complaint is null)
                {
                    return NotFound();
                }

                if (User.IsInRole("Citizen"))
                {
                    var userId = GetAuthenticatedUserId();

                    if (!userId.HasValue)
                    {
                        return Unauthorized();
                    }

                    if (complaint.UserId != userId.Value)
                    {
                        return Forbid();
                    }
                }
                else if (!User.IsInRole("Admin"))
                {
                    return Forbid();
                }

                return Ok(ToResponse(complaint));
            }
            catch (Exception)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to retrieve the complaint.");
            }
        }

        // POST: api/Complaints
        [Authorize(Roles = "Citizen,Admin")]
        [HttpPost]
        public async Task<ActionResult<ComplaintResponse>> CreateComplaint(
            CreateComplaintRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            var authenticatedUserId = GetAuthenticatedUserId();

            if (!authenticatedUserId.HasValue)
            {
                return Unauthorized();
            }

            try
            {
                var authenticatedUser = await _context.Users
                    .AsNoTracking()
                    .FirstOrDefaultAsync(
                        user => user.UserId == authenticatedUserId.Value);

                if (authenticatedUser is null)
                {
                    return Unauthorized();
                }

                if (request.DepartmentId.HasValue &&
                    !await _context.Departments.AnyAsync(
                        department => department.Id == request.DepartmentId.Value))
                {
                    return NotFound("The specified department was not found.");
                }

                var now = DateTime.UtcNow;

                var complaint = new Complaint
                {
                    Id = await GenerateComplaintIdAsync(),
                    Title = request.Title,
                    Description = request.Description,
                    Category = request.Category,
                    Severity = request.Severity,
                    Status = "Submitted",
                    Location = request.Location,
                    CitizenName = authenticatedUser.Name,
                    SubmittedAt = now,
                    UpdatedAt = now,
                    UserId = authenticatedUser.UserId,
                    DepartmentId = request.DepartmentId
                };

                complaint.ComplaintStatusHistories.Add(
                    new ComplaintStatusHistory
                    {
                        ComplaintId = complaint.Id,
                        Status = "Submitted",
                        ChangedAt = now,
                        Complaint = complaint
                    });

                _context.Complaints.Add(complaint);
                await _context.SaveChangesAsync();

                return CreatedAtAction(
                    nameof(GetComplaint),
                    new { id = complaint.Id },
                    ToResponse(complaint));
            }
            catch (DbUpdateException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to create the complaint.");
            }
        }

        // PUT: api/Complaints/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateComplaint(
            string id,
            UpdateComplaintRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            try
            {
                var complaint = await _context.Complaints.FindAsync(id);

                if (complaint is null)
                {
                    return NotFound();
                }

                if (User.IsInRole("Citizen"))
                {
                    var userId = GetAuthenticatedUserId();

                    if (!userId.HasValue)
                    {
                        return Unauthorized();
                    }

                    if (complaint.UserId != userId.Value)
                    {
                        return Forbid();
                    }
                }
                else if (!User.IsInRole("Admin"))
                {
                    return Forbid();
                }

                complaint.Title = request.Title;
                complaint.Description = request.Description;
                complaint.Category = request.Category;
                complaint.Severity = request.Severity;
                complaint.Location = request.Location;
                complaint.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (DbUpdateException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to update the complaint.");
            }
        }

        // PUT: api/Complaints/{id}/status
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(
            string id,
            StatusUpdateRequest request)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            if (!AllowedStatuses.Contains(
                request.Status, StringComparer.Ordinal))
            {
                return BadRequest("The status is not supported.");
            }

            try
            {
                var complaint = await _context.Complaints.FindAsync(id);

                if (complaint is null)
                {
                    return NotFound();
                }

                if (complaint.Status == request.Status)
                {
                    return BadRequest(
                        "The complaint already has this status.");
                }

                var now = DateTime.UtcNow;

                complaint.Status = request.Status;
                complaint.UpdatedAt = now;

                _context.ComplaintStatusHistories.Add(
                    new ComplaintStatusHistory
                    {
                        ComplaintId = complaint.Id,
                        Status = request.Status,
                        ChangedAt = now
                    });

                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (DbUpdateException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to update the complaint status.");
            }
        }

        // PUT: api/Complaints/{id}/department
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}/department")]
        public async Task<IActionResult> AssignDepartment(
            string id,
            DepartmentAssignmentRequest request)
        {
            if (!ModelState.IsValid || request.DepartmentId <= 0)
            {
                return BadRequest(
                    "A valid DepartmentId is required.");
            }

            try
            {
                var complaint = await _context.Complaints.FindAsync(id);

                if (complaint is null)
                {
                    return NotFound("The complaint was not found.");
                }

                var department = await _context.Departments
                    .FindAsync(request.DepartmentId);

                if (department is null)
                {
                    return NotFound("The department was not found.");
                }

                complaint.DepartmentId = department.Id;
                complaint.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (DbUpdateException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to assign the department.");
            }
        }

        // Get authenticated user ID from JWT
        private int? GetAuthenticatedUserId()
        {
            var userIdClaim = User.FindFirst(
                ClaimTypes.NameIdentifier)?.Value;

            return int.TryParse(userIdClaim, out var userId)
                ? userId
                : null;
        }

        // Generate unique complaint ID
        private async Task<string> GenerateComplaintIdAsync()
        {
            string id;

            do
            {
                id = Guid.NewGuid().ToString("N")[..30];
            }
            while (await _context.Complaints.AnyAsync(
                complaint => complaint.Id == id));

            return id;
        }

        // Convert database entity into API response
        private static ComplaintResponse ToResponse(Complaint complaint)
        {
            return new ComplaintResponse
            {
                Id = complaint.Id,
                Title = complaint.Title,
                Description = complaint.Description,
                Category = complaint.Category,
                Severity = complaint.Severity,
                Status = complaint.Status,
                Location = complaint.Location,
                CitizenName = complaint.CitizenName,
                SubmittedAt = complaint.SubmittedAt,
                UpdatedAt = complaint.UpdatedAt,
                DepartmentId = complaint.DepartmentId,

                Department = complaint.Department is null
                    ? null
                    : new DepartmentResponse
                    {
                        Id = complaint.Department.Id,
                        Name = complaint.Department.Name,
                        Description = complaint.Department.Description,
                        ContactEmail = complaint.Department.ContactEmail
                    },

                ComplaintStatusHistories =
                    complaint.ComplaintStatusHistories
                        .Select(history =>
                            new ComplaintStatusHistoryResponse
                            {
                                Id = history.Id,
                                ComplaintId = history.ComplaintId,
                                Status = history.Status,
                                ChangedAt = history.ChangedAt
                            })
                        .ToList()
            };
        }
    }

    public class CreateComplaintRequest
    {
        [Required]
        [StringLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        [Required]
        public string Category { get; set; } = string.Empty;

        [Required]
        public string Severity { get; set; } = string.Empty;

        [Required]
        public string Location { get; set; } = string.Empty;

        public int? DepartmentId { get; set; }
    }

    public class UpdateComplaintRequest
    {
        [Required]
        [StringLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        [Required]
        public string Category { get; set; } = string.Empty;

        [Required]
        public string Severity { get; set; } = string.Empty;

        [Required]
        public string Location { get; set; } = string.Empty;
    }

    public class StatusUpdateRequest
    {
        [Required]
        [StringLength(30)]
        public string Status { get; set; } = string.Empty;
    }

    public class DepartmentAssignmentRequest
    {
        public int DepartmentId { get; set; }
    }

    public class ComplaintResponse
    {
        public string Id { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string Severity { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public string CitizenName { get; set; } = string.Empty;
        public DateTime SubmittedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? DepartmentId { get; set; }
        public DepartmentResponse? Department { get; set; }

        [JsonPropertyName("statusHistory")]
        public List<ComplaintStatusHistoryResponse>
            ComplaintStatusHistories
        { get; set; } = new();
    }

    public class DepartmentResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string ContactEmail { get; set; } = string.Empty;
    }

    public class ComplaintStatusHistoryResponse
    {
        public int Id { get; set; }
        public string ComplaintId { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime ChangedAt { get; set; }
    }
}
