using System;
using System.Collections.Generic;
using System.Linq;

namespace VerbMaster.Services
{
    public readonly record struct LoginStreakTransition(
        int Streak,
        bool DidAdvanceDay,
        bool DidReset,
        int PreviousStreak);

    public static class StreakCalculator
    {
        public static DateTime ToUtcDate(DateTime dt) =>
            (dt.Kind == DateTimeKind.Local ? dt.ToUniversalTime() : dt).Date;

        public static LoginStreakTransition ComputeLoginStreakOnEntry(
            int currentStreak,
            DateTime? lastLoginStreakUtc,
            DateTime? referenceUtcNow = null)
        {
            var today = ToUtcDate(referenceUtcNow ?? DateTime.UtcNow);
            var yesterday = today.AddDays(-1);

            if (!lastLoginStreakUtc.HasValue)
            {
                return new LoginStreakTransition(1, true, false, currentStreak);
            }

            var lastDay = ToUtcDate(lastLoginStreakUtc.Value);

            if (lastDay >= today)
            {
                int stable = Math.Max(1, currentStreak);
                return new LoginStreakTransition(stable, stable != currentStreak, false, currentStreak);
            }

            if (lastDay == yesterday)
            {
                int nextStreak = Math.Max(0, currentStreak) + 1;
                return new LoginStreakTransition(nextStreak, true, false, currentStreak);
            }

            return new LoginStreakTransition(1, true, currentStreak > 0, currentStreak);
        }

        public static int ComputeActiveLoginStreak(
            int currentStreak,
            DateTime? lastLoginStreakUtc,
            DateTime? referenceUtcNow = null)
        {
            if (currentStreak <= 0 || !lastLoginStreakUtc.HasValue)
            {
                return 0;
            }

            var today = ToUtcDate(referenceUtcNow ?? DateTime.UtcNow);
            var yesterday = today.AddDays(-1);
            var lastDay = ToUtcDate(lastLoginStreakUtc.Value);

            return lastDay >= yesterday ? currentStreak : 0;
        }

        public static int ComputeActiveStreak(IEnumerable<DateTime> examDatesUtc, DateTime? referenceUtcNow = null)
        {
            if (examDatesUtc == null) return 0;

            var distinctDays = examDatesUtc
                .Select(ToUtcDate)
                .Distinct()
                .OrderByDescending(d => d)
                .ToList();

            if (distinctDays.Count == 0) return 0;

            var today = ToUtcDate(referenceUtcNow ?? DateTime.UtcNow);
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
