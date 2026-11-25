using System;
using System.Collections.Generic;
using System.Linq;

namespace VerbMaster.Services
{
    public static class StreakCalculator
    {
        public static int ComputeActiveStreak(IEnumerable<DateTime> examDatesUtc, DateTime? referenceUtcNow = null)
        {
            if (examDatesUtc == null) return 0;

            var distinctDays = examDatesUtc
                .Select(d => (d.Kind == DateTimeKind.Local ? d.ToUniversalTime() : d).Date)
                .Distinct()
                .OrderByDescending(d => d)
                .ToList();

            if (distinctDays.Count == 0) return 0;

            var today = (referenceUtcNow ?? DateTime.UtcNow).Date;
            var yesterday = today.AddDays(-1);
            var mostRecentDay = distinctDays[0];

            // Si no se mantuvo la racha ni hoy ni ayer, se reinicia a 0
            if (mostRecentDay != today && mostRecentDay != yesterday)
            {
                return 0;
            }

            int streak = 0;
            for (int i = 0; i < distinctDays.Count; i++)
            {
                var expected = mostRecentDay.AddDays(-i);
                if (distinctDays[i] == expected)
                {
                    streak++;
                }
                else
                {
                    break;
                }
            }

            return streak;
        }
    }
}
