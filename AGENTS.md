# Agent guidelines

## Writing

Write like an engineer talking to a colleague: plain words, direct claims, concrete examples. This covers everything you write: chat replies, READMEs, docs, websites, release notes, code comments, commit messages and PR descriptions. It covers interface text too, and before you write or change anything in an interface, read [UI.md](UI.md) as well.

Before you write or edit a document or interface text, open the whole Writing section and read it again, even if you have a summary of it. If you work from the summary, you'll follow the rules and still sound stiff.

- Use the plain word: "use" not "utilize", "is" not "serves as", "help" not "facilitate". Skip words that only sound impressive (delve, tapestry, pivotal, testament to, game-changer, vibrant, seamless).
- If you catch filler, cut it or replace it with the specific point. Don't swap in a synonym.
- No "it's important to note" or "it's worth mentioning". When you're actually unsure, say so plainly and say why.
- No "Moreover/Furthermore/Additionally" chains, no "It's not X, it's Y", no rhetorical question followed by its answer, no lists of three just for rhythm.
- Lead with the answer. No opening praise, no closing recap, no "let me know if you'd like…" offers.
- Vary sentence length. Contractions are fine. Active voice. Em dashes rarely.
- Use bullets and headers only when the content is a list or long enough to need navigation.
- Same rules in Portuguese: no "vale ressaltar", "é importante destacar", "no cenário atual".

### How it sounds

Say each line out loud, as if the reader were sitting next to you. If it sounds like a definition, a law or a slogan, write it the way you'd say it. The one exception is the opening line that says what a thing is. Watch for these:

- **It explains how a kind of thing works**, when the reader only cares about the one in front of them. Say what this one does, or what happens when they use it.
- **It lines up flat facts** and leaves the reader to work out how they connect. Connect them yourself, in one sentence with "if", "so", "until" or "because".
- **It keeps going after the point is made**, with a line that's there for effect or one the reader could finish alone.
- **It explains the page instead of the subject**: a legend for a symbol, or a sentence about what a section covers or where a link goes. Use a symbol nobody has to look up, and put the link on words that already say where it goes.
- **It sounds good but says nothing you could check**, like "A window worth looking at" or a bold catchphrase at the start of a list item. Say what the thing does, or drop the line.

| Not this | This |
| --- | --- |
| An air fryer heats food. It always has a basket and a dial. The dial sets the temperature. | Open the basket and turn the dial to the temperature you want. |
| There are two ways to export. Fast copies the video without encoding it again. Exact cuts on the frames you marked. | Export with Exact if the clip has to start and end on the frames you marked. Fast doesn't encode the video again, so you may get a little extra on each side. |
| Under a table: "Prices from May. A dash means I couldn't find out." | A "?" in those cells, and "Prices from May" under the table. |
| **Clips that are yours.** They're plain MP4 files in a folder on your PC. | Clips are plain MP4 files in a folder on your PC. |

This happens most when you're trying to be brief, in captions, footnotes, table notes and list items: you cut the connecting words first and end up with a row of stiff little statements. If a text has to get shorter, take out a whole fact instead, but never a warning or a limit.

Don't go too far the other way either. Casual means the words you'd use with a colleague, not jokes, slang or cheering, and the numbers, names and limits stay exact. When you're editing, leave a line that already works. Wording you'd have picked differently isn't a reason to change it.

### Documents

This is for READMEs, docs, websites, release notes and anything else someone reads on its own.

- Aim for technical, casual and easy to read. It's marketing only when you're asked for marketing, and even then every claim is one the reader could check.
- Start with what the thing is and what it does, so that someone who has never heard of it can follow.
- For anything the reader does, say what to do and what they get, in the order it happens: "Press Ctrl+S without leaving the game to save the last minute."
- Headings name what's under them: "Installing", not "Before you begin". Don't open a section by saying what it's about.
- When the owner gives you their own words, keep them, bluntness included, even where they break a rule here. Fix the grammar and any fact that's wrong, and say which facts you changed. Never make up an opinion or an experience for them.
- If you couldn't find something out, tell the person you're handing the document to. The document mentions it only if its reader needs to know.

### Before you hand it over

It's hard to spot your own stiff lines, because you already know what you meant. When you write a new document or rewrite part of one, have someone who didn't write it read it, such as a new agent with no history. Give them the whole Writing section, the text, the facts it's based on, and who will read it and why. Ask them to quote every line they wouldn't say out loud and say how they'd say it, and to leave the rest alone. Check their changes against the facts before you take them. One round will do. If there's nobody to ask, go through it line by line against "How it sounds" yourself, and say that nobody else has read it.

"Checks" in [UI.md](UI.md) says how to do this for interface text. Read everything else over yourself: chat replies, commit messages, pull request descriptions, code comments and small edits.

## Code

In code projects, follow [ARCHITECTURE.md](ARCHITECTURE.md) for how to structure, write and test code. The rules below still apply.

- Names say what the thing does. No Enhanced/Advanced/Smart prefixes. Follow the existing codebase's naming conventions, even when they differ from these rules.
- Write almost no comments. "Comments" in ARCHITECTURE.md lists the few kinds allowed, and the pull request check fails on the rest.

## Housekeeping

Commit messages, pull request descriptions, tags, release notes and anything else that stays in a project's history must be self-contained. A reader who has only the repository should understand what changed and why, without access to the conversation, tool or person that produced it.

- Commit messages use the imperative mood and say what changed and why: "Fix null deref in invoice export when customer has no tax ID", not "Update code" or "Improve handling".
- No trailers or tool footers. Don't add "Co-authored-by:", "Signed-off-by:", or a "Generated with" or "Generated by" line, even when the tool writing the message adds one by default.
- No references to outside context: chat threads, sessions, prompts, who asked for the change, or links to the tool that made it. If a reason came from a conversation, write the reason itself.
- A link to the same repository's own issues or pull requests is fine, as long as the message still says what it needs to without following the link.
- Author commits as the repository's owner, hazylua <hazylua@proton.me>, not as the agent or tool that wrote them. Set the name and email in the repository's git config before the first commit. Hosts credit every other commit author when they combine commits, which adds a trailer.
- When you merge or combine commits, write the whole message yourself. Never accept a message the host generates: it can list the original commits and add trailers.

A check on every pull request enforces these rules, along with "Comments" and "Internationalization" in [ARCHITECTURE.md](ARCHITECTURE.md). It fails when the description or a commit message has a trailer, a tool footer or a link to a chat, session or the tool, or when a commit's author isn't the owner, and it runs again when the description is edited. Never merge while it fails. Fix the description or the commits; don't work around the check.

To fix the author of commits already on a branch, set the name and email in git config, rewrite the branch with `git rebase --exec 'git commit --amend --no-edit --reset-author' <base>`, and force-push it.

### On GitHub

- A squash merge left to GitHub's default message lists every commit and appends `Co-authored-by:` for each author other than the one merging. Through the API, always pass both `commit_title` and `commit_message` to `PUT /repos/{owner}/{repo}/pulls/{number}/merge`, with `commit_message` holding the body you wrote.
- GitHub shows `hazylua@proton.me` commits as the hazylua account, so commits authored that way need no co-author credit.
- The check is the action `hazylua/agents/checks/pull-request`. It reads the pull request through the API and never checks out the repository. Every repository runs it from `.github/workflows/pull-request.yml`:

```yaml
name: Pull request

on:
  pull_request:
    types: [opened, edited, reopened, synchronize, labeled, unlabeled]

permissions:
  contents: read
  pull-requests: write

concurrency:
  group: pull-request-${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  housekeeping:
    runs-on: ubuntu-latest
    steps:
      - uses: hazylua/agents/checks/pull-request@main
```

### With Claude Code

- Claude Code adds a "Generated with Claude Code" line to pull request descriptions, and `Co-Authored-By:` and `Claude-Session:` trailers to commits, unless the repository's `.claude/settings.json` turns them off. Commit this file to every repository:

```json
{
  "attribution": { "commit": "", "pr": "" },
  "env": { "CLAUDE_CODE_SUPPRESS_SESSION_ATTRIBUTION": "1" }
}
```

- Cloud sessions append `_Generated by [Claude Code](https://claude.ai/code)_`, sometimes with a session link, to every pull request description they create or edit, and an agent can't get rid of it: each edit it makes through the API puts the line back. The check deletes that line, when it ends the description, with the workflow's own token, which is why the workflow needs `pull-requests: write`. Never write the line yourself. Every other footer still fails the check.

## Branding

This covers anything you make that carries a project's brand: wordmarks, icons, window titles, installers, store listings and images.

- **Leave "hazylua" out unless asked for it.** A project's brand is its own name. A project named `notes` is `://notes` in its wordmark, not `hazylua://notes`, and "notes" in plain text, even where a design system's examples show the longer form. This is about branding only: addresses, repository names, licenses and commit authors keep "hazylua" where they need it.
- **Never ship a blank icon.** Until a project has its own icon, use the default one, a hand-drawn moon on an uneven pebble, everywhere an icon shows: browser tab, app, taskbar, tray, installer, extension. That also rules out the framework's or toolkit's stock icon. Don't draw a new icon unless asked. When the project gets its own, replace the default in all of those places.

### Icon backgrounds

The shape behind an icon's drawing says what the icon stands for. When you're asked to draw an icon, pick the background by that:

- **A project gets a pebble:** a rounded, uneven blob, like the one in the default icon. An app, a tool, an extension or a set of scripts is a project. Draw a new pebble for each one, so no two are the same.
- **A system gets a cut slab:** a square with straight, slightly crooked edges and sharp corners, as if cut by hand. A system is something projects are built on, such as a design system. The shape is [brand/slab.svg](brand/slab.svg), also at <https://hazylua.dev/agents/brand/slab.svg>.

Both are black with a white drawing in light mode, the reverse in dark.

### Drawing an icon

Sizes here are in units of a 48 by 48 grid, where the background is about 43 units across.

**The idea**

- Draw one subject per icon, and prefer a cute or slightly strange creature or thing over a generic symbol.
- Leave out any detail that disappears at 16 px.

**The line**

- Draw with one thick, solid line, 2.5 to 3.2 units wide on average. That's about 1 px in a 16 px icon.
- Make it look drawn by hand: the width varies a little, the line wobbles and its ends are round. Don't add pencil texture, grain or gradients.
- Use a solid shape only for small parts, such as an eye.

**The spacing**

- Make the drawing 25 to 31 units on its longest side, and keep about 4.5 units or more between it and the edge of its background.
- **No near-tangents.** A near-tangent is two lines, or a line and an edge, that almost touch or only graze each other. It looks like a mistake, and at 16 px the two merge into a blob. Either join them with a real overlap or keep them clearly apart, with a gap about as wide as the line, around 2.5 units. Evenly spaced lines that belong together, such as the ridges of a fingerprint, can sit closer.
- Look for near-tangents where an inner line ends near the outline, where two curves run side by side, and where the drawing comes close to its background's edge. To fix one, shorten or move the inner line. Don't thin it to make room.
- Leave no loose end that looks like it should join another line.

**The file**

- Make one SVG with two filled paths, the background and the drawing, and turn strokes into shapes so the line looks the same everywhere. Give it a label that names the subject, and keep it to about 8 KB.
- Switch between light and dark inside the SVG with `prefers-color-scheme`. Also export a fixed black version, a fixed white version, one of the drawing alone, and PNGs.

**Before you show it**

- Look at it large, at 32 px and at 16 px, in light and dark, and next to the project's other icons if there are any.
- For a new icon, offer about five options and say which are weakest at 16 px.

### The default icon

It's [brand/icon.svg](brand/icon.svg), also at <https://hazylua.dev/agents/brand/icon.svg>. Copy it into the project instead of linking to it, and make the sizes and formats the platform needs from that file. Don't redraw it.

It's black and white: a white moon on a black pebble in light mode, the reverse in dark. Don't recolor it, even when the project has its own palette.

- **Where the SVG can follow the mode**, such as a browser tab: use the file as it is.
- **Formats with one version**, such as `.ico` and `.png`: use the light mode's version with a transparent background. The white moon shows on any background.
- **Where an image must be opaque**, such as a phone's home screen: put that version on white, with a small margin.
- **System tray:** the light mode's version on a light taskbar, the dark mode's on a dark one.

## New repositories

Name the default branch `main`, never `master`, so scripts, CI triggers and instructions work in every repository without an exception: `git init -b main`, and on GitHub check that the account's default branch setting is `main` before creating one. Add the pull request workflow and `.claude/settings.json` from "Housekeeping" in the first commit. Rename an existing repository's default branch only when asked.

## Writing instructions

When you write a rule for agents, in this file or any other:

- **State the general rule first, independent of any one tool, host or platform.** Say what must hold and why, in terms that still apply if the tool changes.
- **Then add a section per specific case** (a host, a language, a framework) that says how to meet the rule there: names, config, commands, pitfalls. A specific section adds to the general rule and never contradicts it.
- When only one case exists today, still write the general rule and that one case separately, so a second case is a new section and not a rewrite.
- **Prefer a check to a sentence.** When a tool can enforce a rule (a type, a lint rule, a test, a CI step), add the check and keep the rule's text short, naming the check, so a reader knows the rule is enforced and where. Prose is for judgment calls no tool can make. When a mistake repeats a rule that already exists, add a check instead of another sentence.

## Publishing on hazylua.dev

Before a task that builds or deploys anything served on hazylua.dev, read [PUBLISHING.md](PUBLISHING.md).
