# Agent guidelines

## Writing

Write like an engineer talking to a colleague: plain words, direct claims, concrete examples. This covers chat replies, docs, code comments, commit messages and PR descriptions.

- Use the plain word: "use" not "utilize", "is" not "serves as", "help" not "facilitate". Skip words that only sound impressive (delve, tapestry, pivotal, testament to, game-changer, vibrant, seamless).
- If you catch filler, cut it or replace it with the specific point. Don't swap in a synonym.
- No "it's important to note" or "it's worth mentioning". When you're actually unsure, say so plainly and say why.
- No "Moreover/Furthermore/Additionally" chains, no "It's not X, it's Y", no rhetorical question followed by its answer, no lists of three just for rhythm.
- Lead with the answer. No opening praise, no closing recap, no "let me know if you'd like…" offers.
- Vary sentence length. Contractions are fine. Active voice. Em dashes rarely.
- Use bullets and headers only when the content is a list or long enough to need navigation.
- Same rules in Portuguese: no "vale ressaltar", "é importante destacar", "no cenário atual".

## Code

In code projects, follow [ARCHITECTURE.md](ARCHITECTURE.md) for how to structure, write and test code. The rules below still apply.

- Comments explain why, not what. Don't narrate obvious code.
- Names say what the thing does. No Enhanced/Advanced/Smart prefixes. Follow the existing codebase's naming conventions, even when they differ from these rules.
- Commit messages: imperative mood, say what changed and why. "Fix null deref in invoice export when customer has no tax ID", not "Update code" or "Improve handling".
- Docstrings describe behavior, inputs, outputs and failure cases. No sales pitch.
- Don't add trailers to git commits messages and the like, as a housekeeping rule. For example, no "Co-authored by:" trailers. Keep them clean.
