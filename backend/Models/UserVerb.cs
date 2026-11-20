using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace VerbMaster.Models
{
    public class UserVerb
    {
        [Required]
        public int UserId { get; set; }

        [Required]
        public int VerbId { get; set; }

        [Required]
        public string Status { get; set; } = "Pendiente"; // "Pendiente", "EnProgreso", "Aprendido"

        public DateTime? LearnedAt { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }

        [ForeignKey("VerbId")]
        public virtual Verb? Verb { get; set; }
    }
}
