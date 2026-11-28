# Claude Code

All workspace rules live in [AGENTS.md](AGENTS.md) and [COMMON_RULES.md](COMMON_RULES.md) (shared with Antigravity, Cursor, Copilot, Codex, and Kiro).
Edit those files, not this file.

@AGENTS.md
@COMMON_RULES.md

Project skills (auto-discovered from `.claude/skills/`):

- **Common / Cross-Repo**
  - `hr-fusion-fullstack-contract`: load whenever work spans `Back-end/` and `Fount-end/`, or touches API contracts, enums, or permissions.
- **Back-end (`Back-end/`)**
  - `hr-fusion-be-production-safety`: load for every backend task.
  - `hr-fusion-be-module-patterns`: load when adding/changing controllers, services, DTOs, responses, messages, or enums.
  - `hr-fusion-be-database`: load when touching Sequelize models, queries, transactions, soft deletes, or migrations.
  - `hr-fusion-be-code-standards`: load for every backend change and before reporting done.
- **Front-end (`Fount-end/`)**
  - `hr-fusion-production-safety`: load for every frontend task.
  - `hr-fusion-ui`: load before building or changing any UI (`references/components.md` has exact props).
  - `hr-fusion-api-constants`: load before adding labels, messages, constants, endpoints, or API calls.
  - `hr-fusion-code-standards`: load for every frontend change and before reporting done.
