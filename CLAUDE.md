# Claude Code

All workspace rules live in [AGENTS.md](AGENTS.md) and [COMMON_RULES.md](COMMON_RULES.md) (shared with Antigravity, Cursor, Copilot, Codex, and Kiro).
Edit those files, not this file.

@AGENTS.md
@COMMON_RULES.md

Project skills (auto-discovered from `.claude/skills/`):

- **Common / Cross-Repo**
  - `bug-and-brew-fullstack-contract`: load whenever work spans `backend/` and `frontend/`, or touches API contracts, enums, or permissions.
- **Back-end (`backend/`)**
  - `bug-and-brew-be-production-safety`: load for every backend task.
  - `bug-and-brew-be-module-patterns`: load when adding/changing controllers, services, DTOs, responses, messages, or enums.
  - `bug-and-brew-be-database`: load when touching database models, queries, transactions, soft deletes, or migrations.
  - `bug-and-brew-be-code-standards`: load for every backend change and before reporting done.
- **Front-end (`frontend/`)**
  - `bug-and-brew-production-safety`: load for every frontend task.
  - `bug-and-brew-ui`: load before building or changing any UI (`references/components.md` has exact props).
  - `bug-and-brew-api-constants`: load before adding labels, messages, constants, endpoints, or API calls.
  - `bug-and-brew-code-standards`: load for every frontend change and before reporting done.
