# Changesets

Each `*.md` file in this folder (other than this one) is a changeset: a note
saying which packages a pull request changes, how big the change is
(`patch`, `minor` or `major`), and what to write in their changelogs.

Add one to your pull request with:

```sh
pnpm changeset
```

The files are consumed and deleted when the next release is cut. See
[Releasing](../README.md#releasing) in the root README for the whole flow.
