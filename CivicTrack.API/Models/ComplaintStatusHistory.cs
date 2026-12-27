
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CivicTrack.API.Models
{
    public class ComplaintStatusHistory
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required(ErrorMessage = "Complaint ID is required.")]
        [StringLength(30)]
        public string ComplaintId { get; set; } = string.Empty;

        [Required(ErrorMessage = "Status is required.")]
        [StringLength(30)]
        [RegularExpression(
            "^(Submitted|Under Review|Assigned|In Progress|Resolved|Rejected)$",
            ErrorMessage = "Invalid complaint status.")]
        public string Status { get; set; } = "Submitted";

        public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(ComplaintId))]
        public Complaint Complaint { get; set; } = null!;
    }
}
