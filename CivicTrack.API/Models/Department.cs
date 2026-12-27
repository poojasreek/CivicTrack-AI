
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CivicTrack.API.Models
{
    public class Department
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required(ErrorMessage = "Department name is required.")]
        [StringLength(100, MinimumLength = 2,
            ErrorMessage = "Department name must be between 2 and 100 characters.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Department description is required.")]
        [StringLength(500, MinimumLength = 5,
            ErrorMessage = "Description must be between 5 and 500 characters.")]
        public string Description { get; set; } = string.Empty;

        [Required(ErrorMessage = "Contact email is required.")]
        [StringLength(150)]
        [EmailAddress(ErrorMessage = "Enter a valid email address.")]
        public string ContactEmail { get; set; } = string.Empty;

        public ICollection<Complaint> Complaints { get; set; }
            = new List<Complaint>();
    }
}
