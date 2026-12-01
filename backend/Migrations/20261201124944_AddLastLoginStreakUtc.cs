using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VerbMaster.Migrations
{
    /// <inheritdoc />
    public partial class AddLastLoginStreakUtc : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "LastLoginStreakUtc",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.Sql(
                @"UPDATE ""Users"" SET ""LastLoginStreakUtc"" = COALESCE(""LastActivity"", NOW() AT TIME ZONE 'UTC') WHERE ""Streak"" > 0 AND ""LastLoginStreakUtc"" IS NULL;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastLoginStreakUtc",
                table: "Users");
        }
    }
}
