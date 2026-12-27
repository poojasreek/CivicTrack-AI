
using CivicTrack.API.Data;
using CivicTrack.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CivicTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DepartmentsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public DepartmentsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Departments
        // Admin and Citizen can view all departments.
        [Authorize(Roles = "Citizen,Admin")]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Department>>> GetDepartments()
        {
            try
            {
                var departments = await _context.Departments
                    .AsNoTracking()
                    .ToListAsync();

                return Ok(departments);
            }
            catch (Exception)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to retrieve departments.");
            }
        }

        // GET: api/Departments/{id}
        // Admin and Citizen can view one department.
        [Authorize(Roles = "Citizen,Admin")]
        [HttpGet("{id}")]
        public async Task<ActionResult<Department>> GetDepartment(int id)
        {
            try
            {
                var department = await _context.Departments
                    .AsNoTracking()
                    .FirstOrDefaultAsync(item => item.Id == id);

                if (department is null)
                {
                    return NotFound();
                }

                return Ok(department);
            }
            catch (Exception)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to retrieve the department.");
            }
        }

        // POST: api/Departments
        // Only Admin can create a department.
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<Department>> CreateDepartment(
            Department department)
        {
            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            try
            {
                _context.Departments.Add(department);

                await _context.SaveChangesAsync();

                return CreatedAtAction(
                    nameof(GetDepartment),
                    new { id = department.Id },
                    department);
            }
            catch (DbUpdateException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to create the department.");
            }
        }

        // PUT: api/Departments/{id}
        // Only Admin can update a department.
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDepartment(
            int id,
            Department department)
        {
            if (id != department.Id)
            {
                return BadRequest(
                    "The route ID does not match the department ID.");
            }

            if (!ModelState.IsValid)
            {
                return ValidationProblem(ModelState);
            }

            try
            {
                var existingDepartment = await _context.Departments
                    .FirstOrDefaultAsync(item => item.Id == id);

                if (existingDepartment is null)
                {
                    return NotFound();
                }

                existingDepartment.Name = department.Name;
                existingDepartment.Description = department.Description;
                existingDepartment.ContactEmail = department.ContactEmail;

                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (DbUpdateConcurrencyException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "The department was changed by another request.");
            }
            catch (DbUpdateException)
            {
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "Unable to update the department.");
            }
        }

        // DELETE: api/Departments/{id}
        // Only Admin can delete a department.
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDepartment(int id)
        {
            try
            {
                var department = await _context.Departments
                    .FindAsync(id);

                if (department is null)
                {
                    return NotFound();
                }

                _context.Departments.Remove(department);

                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (DbUpdateException)
            {
                return Conflict(new
                {
                    message = "This department cannot be deleted because it may be assigned to existing complaints."
                });
            }
        }
    }
}
