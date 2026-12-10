# AGENTS.md

Project rules: `CLAUDE.md`. This file lists the checks that `qatro-kit` verify runs.

## Commands

### backend (`backend/`)

```sh
uv run pytest -q
uv run ruff check .
```

### frontend (`frontend/`)

```sh
pnpm test
```
