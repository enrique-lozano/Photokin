# Commit message convention for Photokin

We follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)
so commits are easy to read and search:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

The description (subject) must start with an **uppercase** letter.

## Types

- **build**: Build system or external dependencies (upgrade/remove packages...)
- **chore**: Maintenance that doesn't fit another type
- **ci**: CI configuration files and scripts
- **docs**: Documentation only
- **feat**: A new feature
- **fix**: A bug fix
- **perf**: A code change that improves performance
- **refactor**: A change that neither fixes a bug nor adds a feature, including moving or renaming files
- **test**: Adding missing tests or correcting existing ones

Usually you will only need `fix` and `feat`.

## Scopes

Scopes are optional. The valid ones are defined in
[VALID_COMMIT_SCOPES.ts](VALID_COMMIT_SCOPES.ts), with a short note on when to
use each.

```
<type>(<scope>): <short summary>
  │       │             │
  │       │             └─⫸ Present tense. First letter capitalized. No period at the end.
  │       │
  │       └─⫸ Scope: one of those in VALID_COMMIT_SCOPES.ts (optional)
  │
  └─⫸ Type: build|chore|ci|docs|feat|fix|perf|refactor|test
```

Check the [latest commits](https://github.com/enrique-lozano/Photokin/commits/main)
for examples. A commit hook (commitlint) validates the message when you commit.

## Pull request titles

PRs are squash-merged, so the PR title becomes the commit message on
`develop`. Write it in this same format.

## A final note

We won't be strict with contributors: if your commits don't follow the
convention, the worst that happens is that we squash them into one commit with
a proper message.

AI-generated commits must include the `Includes-AI-Code: true` trailer.
