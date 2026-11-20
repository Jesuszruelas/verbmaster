using System.Threading.Tasks;
using VerbMaster.Models;

namespace VerbMaster.Services.Interfaces
{
    public interface IExamService
    {
        Task<ExamResult> RegisterExamAsync(int userId, ExamResult result);
    }
}
