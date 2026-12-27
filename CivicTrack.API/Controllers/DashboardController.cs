
using System.Security.Claims;
using CivicTrack.API.Data;
using CivicTrack.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CivicTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Citizen")]
    public class DashboardController : ControllerBase
    {
        private readonly AppDbContext _context;

        public DashboardController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Dashboard/summary
        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
        {
            try
            {
                // Get logged-in user ID from JWT.
                var userIdClaim = User.FindFirst(
                    ClaimTypes.NameIdentifier)?.Value;

                if (!int.TryParse(userIdClaim, out int userId))
                {
                    return Unauthorized(new
                    {
                        message = "Invalid user authentication."
                    });
                }

                // Start with complaints belonging to the database.
                IQueryable<Complaint> complaintsQuery =
                    _context.Complaints.AsNoTracking();

                // Citizens can access only their own complaints.
                if (User.IsInRole("Citizen"))
                {
                    complaintsQuery = complaintsQuery
                        .Where(complaint => complaint.UserId == userId);
                }

                // ADMIN DASHBOARD
                if (User.IsInRole("Admin"))
                {
                    var totalComplaints =
                        await complaintsQuery.CountAsync();

                    var submittedComplaints =
                        await complaintsQuery.CountAsync(
                            complaint => complaint.Status == "Submitted");

                    var pendingComplaints =
                        await complaintsQuery.CountAsync(
                            complaint =>
                                complaint.Status == "Submitted" ||
                                complaint.Status == "Under Review");

                    var activeComplaints =
                        await complaintsQuery.CountAsync(
                            complaint =>
                                complaint.Status != "Resolved" &&
                                complaint.Status != "Rejected");

                    var inProgressComplaints =
                        await complaintsQuery.CountAsync(
                            complaint => complaint.Status == "In Progress");

                    var resolvedComplaints =
                        await complaintsQuery.CountAsync(
                            complaint => complaint.Status == "Resolved");

                    var rejectedComplaints =
                        await complaintsQuery.CountAsync(
                            complaint => complaint.Status == "Rejected");

                    var totalDepartments =
                        await _context.Departments.CountAsync();

                    return Ok(new
                    {
                        totalComplaints,
                        submittedComplaints,
                        pendingComplaints,
                        activeComplaints,
                        inProgressComplaints,
                        resolvedComplaints,
                        rejectedComplaints,
                        totalDepartments
                    });
                }

                // CITIZEN DASHBOARD

                var citizenTotalComplaints =
                    await complaintsQuery.CountAsync();

                var citizenActiveComplaints =
                    await complaintsQuery.CountAsync(
                        complaint =>
                            complaint.Status != "Resolved" &&
                            complaint.Status != "Rejected");

                var citizenResolvedComplaints =
                    await complaintsQuery.CountAsync(
                        complaint => complaint.Status == "Resolved");

                var citizenCriticalComplaints =
                    await complaintsQuery.CountAsync(
                        complaint => complaint.Severity == "Critical");

                // Get the latest four complaints of this citizen.
                var latestComplaints = await complaintsQuery
                    .Include(complaint => complaint.Department)
                    .OrderByDescending(complaint => complaint.SubmittedAt)
                    .Take(4)
                    .Select(complaint => new
                    {
                        id = complaint.Id,
                        title = complaint.Title,
                        location = complaint.Location,
                        category = complaint.Category,
                        severity = complaint.Severity,
                        status = complaint.Status,
                        submittedAt = complaint.SubmittedAt,
                        departmentName = complaint.Department != null
                            ? complaint.Department.Name
                            : null
                    })
                    .ToListAsync();

                return Ok(new
                {
                    totalComplaints = citizenTotalComplaints,
                    activeComplaints = citizenActiveComplaints,
                    resolvedComplaints = citizenResolvedComplaints,
                    criticalComplaints = citizenCriticalComplaints,
                    latestComplaints
                });
            }
            catch (Exception)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to retrieve the dashboard summary.");
            }
        }
    }
}
