using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace VerbMaster.Models
{
    public class ExamResult
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        public DateTime Date { get; set; }

        [Required]
        public string Type { get; set; } = null!; // Formas Verbales, Traducción, Emparejar

        [Required]
        public string Score { get; set; } = null!; // e.g., "8/10"

        public int TotalQuestions { get; set; } = 10;

        [Required]
        public string Status { get; set; } = null!; // Aprobado, Reprobado

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
