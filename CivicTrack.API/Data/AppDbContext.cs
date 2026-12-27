
using CivicTrack.API.Models;
using Microsoft.EntityFrameworkCore;

namespace CivicTrack.API.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        // Database tables
        public DbSet<User> Users => Set<User>();

        public DbSet<Department> Departments => Set<Department>();

        public DbSet<Complaint> Complaints => Set<Complaint>();

        public DbSet<ComplaintStatusHistory> ComplaintStatusHistories
            => Set<ComplaintStatusHistory>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Complaint primary key
            modelBuilder.Entity<Complaint>()
                .HasKey(complaint => complaint.Id);

            // Complaint indexes
            modelBuilder.Entity<Complaint>()
                .HasIndex(complaint => complaint.Status);

            modelBuilder.Entity<Complaint>()
                .HasIndex(complaint => complaint.Category);

            // User and Complaint relationship
            // Deleting a user will not automatically delete complaints.
            modelBuilder.Entity<User>()
                .HasMany<Complaint>()
                .WithOne(complaint => complaint.User)
                .HasForeignKey(complaint => complaint.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            // Department and Complaint relationship
            // Deleting a department sets DepartmentId to NULL.
            modelBuilder.Entity<Department>()
                .HasMany(department => department.Complaints)
                .WithOne(complaint => complaint.Department)
                .HasForeignKey(complaint => complaint.DepartmentId)
                .OnDelete(DeleteBehavior.SetNull);

            // Complaint and Status History relationship
            // Deleting a complaint deletes its status history.
            modelBuilder.Entity<ComplaintStatusHistory>()
                .HasOne(history => history.Complaint)
                .WithMany(complaint => complaint.ComplaintStatusHistories)
                .HasForeignKey(history => history.ComplaintId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
