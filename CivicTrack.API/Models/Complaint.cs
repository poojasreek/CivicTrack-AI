using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CivicTrack.API.Models
{
    public class Complaint
    {
        [Key]
        [Required]
        [StringLength(30)]
        public string Id { get; set; } = string.Empty;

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
        public string Status { get; set; } = "Submitted";

        [Required]
        public string Location { get; set; } = string.Empty;

        [Required]
        public string CitizenName { get; set; } = string.Empty;

        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public int? UserId { get; set; }

        public User? User { get; set; }

        [ForeignKey(nameof(Department))]
        public int? DepartmentId { get; set; }

        public Department? Department { get; set; }

        public ICollection<ComplaintStatusHistory> ComplaintStatusHistories { get; set; } = new List<ComplaintStatusHistory>();
    }
}
