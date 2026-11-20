using System.ComponentModel.DataAnnotations;

namespace VerbMaster.Models {
    public class Verb {
  
            [Key]
            public int IdVerb { get; set; }

            [Required]
            public string NameVerb { get; set; } = null!;

            [Required]
            public string Present { get; set; } = null!;

            [Required]
            public string Past { get; set; } = null!;

            [Required]
            public string Participle { get; set; } = null!;

            [Required]
            public string Translation { get; set; } = null!;

            public bool Irregular { get; set; }

            [Required]
            public string Level { get; set; } = null!;

            public string Future { get; set; } = "";

            public string? Color { get; set; }
        
    }
}
