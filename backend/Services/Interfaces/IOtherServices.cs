using VerbMaster.Models;

namespace VerbMaster.Services.Interfaces
{
    public interface IVerbService
    {
        Task<IEnumerable<Verb>> GetAllVerbsAsync();
        Task<Verb?> GetVerbByIdAsync(int id);
        Task<Verb> CreateVerbAsync(Verb verb);
        Task<Verb?> UpdateVerbAsync(int id, Verb verb);
        Task<bool> DeleteVerbAsync(int id);
    }

    public interface ISentenceService
    {
        Task<IEnumerable<object>> GetAllSentencesAsync();
        Task<IEnumerable<VerbSentence>> GetSentencesByVerbIdAsync(int verbId);
        Task<IEnumerable<VerbSentence>> GetRandomSentencesAsync(int count);
        Task<VerbSentence> CreateSentenceAsync(VerbSentence sentence);
        Task<VerbSentence?> UpdateSentenceAsync(int id, VerbSentence sentence);
        Task<bool> DeleteSentenceAsync(int id);
    }

    public interface IHistoryService
    {
        Task<IEnumerable<ExamResult>> GetUserHistoryAsync(int userId);
        Task<ExamResult> SaveExamResultAsync(ExamResult result);
        Task<int> GetUserStreakAsync(int userId);
    }
}
