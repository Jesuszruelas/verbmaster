using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace VerbMaster.Models
{
    public class VerbSentence
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int VerbId { get; set; }

        [Required]
        public string Sentence { get; set; } = null!; // Example: "I [GAP] to the store yesterday."

        [Required]
        public string CorrectWord { get; set; } = null!; // Example: "went"

        [Required]
        public string Translation { get; set; } = null!; // Example: "Fui a la tienda ayer."

        [ForeignKey("VerbId")]
        public virtual Verb? Verb { get; set; }
    }
}
