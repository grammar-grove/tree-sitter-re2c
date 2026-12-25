# tree-sitter-re2c

[![CI](https://github.com/grammar-grove/tree-sitter-re2c/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-re2c/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for re2c, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [tree-sitter-grammars/tree-sitter-re2c](https://github.com/tree-sitter-grammars/tree-sitter-re2c). Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## Known limitations

- Flex compatibility syntax (`-F`): `{name}` references, definitions without `=`, and raw non-ASCII characters are
  not parsed. It is a different language selected by a command-line flag, and `{name}` cannot be told from an action.
- Host code is not parsed. In an action, a single quote starts a character or string literal whenever another quote
  follows on the line, because the host language is not known. Two OCaml or Haskell names ending in a prime, or one
  before a character literal, can therefore hide a brace and end the action early.
- As re2c does, a `:=` action takes every following indented line. A brace that is never closed is a syntax error.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.
