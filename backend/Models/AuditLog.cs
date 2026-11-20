using System;
using System.ComponentModel.DataAnnotations;

namespace VerbMaster.Models
{
    public class AuditLog
    {
        [Key]
        public int Id { get; set; }
        
        public string? UserId { get; set; }
        
        [Required]
        public string Action { get; set; } = null!;
        
        [Required]
        public string TableName { get; set; } = null!;
        
        [Required]
        public DateTime Timestamp { get; set; }
        
        public string? Details { get; set; } // JSON format suggested
    }
}
