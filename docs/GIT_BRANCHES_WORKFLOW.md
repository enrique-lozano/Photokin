# Git/GitHub branches workflow

As a rule, collaborators create working branches (`fix/xxxx`, `feature/xxxx`...)
starting from `develop`. When your change is ready, open a Pull Request against
`develop`. Below is the purpose of each branch.

## Branch summary

| Branch name                 | Description, instructions, notes...                         | Protected |
| --------------------------- | ----------------------------------------------------------- | --------- |
| `main`                      | Only accepts merges from `develop`                          | Yes       |
| `develop`                   | Accepts merges from the working branches (next row)         | Yes       |
| `feature/xxxx`, `fix/xxxx`… | Originates from `develop` and is merged back into it by PR  | No        |

### Branch `main`

The default branch. It contains the code of the latest released version of
Photokin. It is only updated in two cases:

- **Merge/Pull request from `develop`**: a new version is about to be released.
  Bump the version in `package.json` in that PR, then run the **Release**
  workflow on `main`.
- **Documentation or CI/CD updates**: quick changes that don't affect the
  released app can be committed directly here (project admins only). No new
  version is created. Changes to `website/` deploy the website from this branch.

This is a protected branch: nothing enters it without the maintainers' approval.

### Branch `develop`

Contains the code that will go into the next release. Changes are only accepted
via Pull Request from working branches, and maintainers keep it up to date with
`main`.

Every Pull Request merged here is listed as a separate item in the release
notes, grouped by its label (`type: enhancement`, `type: bug`,
`type: performance`...). See `.github/release.yml`. Add the right `type:` label
to your PR.

This is also a protected branch.

### Working branches

Where development happens. Usually named `feature/xxxx` or `fix/xxxx`, but name
them whatever you see fit. They are deleted from the remote once merged into
`develop`.

## Merging

Feature PRs are **squash-merged** into `develop`, so each one becomes a single
commit whose message is the PR title. Keep PR titles in the
[commit message convention](COMMIT_MSG.md). `develop` is merged into `main` with
a regular merge commit.

## Required checks

| Branch    | Required checks                       |
| --------- | ------------------------------------- |
| `main`    | `checklist`                           |
| `develop` | `lint_and_test`, `checklist`          |

Both branches also require a Pull Request and resolved conversations, and block
deletion. Admins may bypass these rules for the documentation/CI updates
described above.
