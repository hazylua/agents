# Interfaces

Read this before writing anything a user sees or does in an interface: labels, buttons, help text, messages, empty states, dialogs, and how they behave.

## Copy

Every string says something that neither the screen nor the words before it already say. If nothing would be lost without a string, or without part of one, cut it.

- State a fact once and stop. Don't add what the reader can work out from it: "Settings applied but not saved", not "Settings applied but not saved, so they end with this session". Keep a consequence they can't work out only when it's a change: "Synced visits are deleted from this browser". Say what an action affects, never what it leaves alone: "from this browser", not "A backend's copy stays".
- Describe what the software did, is doing or will do. Don't talk to the reader: no reassurance ("Your settings haven't changed") and no defending how the software works. Write "you" or "your" only to tell the reader's things from someone else's.
- An empty state or a dialog title is a statement that names the state or the action: "No clips", "New workspace", "Delete all visits". Not a question, and not how the state fills up ("Clips you save are listed here").
- Most sections need no description. To test one, read the heading and the controls without it and name a specific mistake someone would make. If there is none, cut it. If there is, try a clearer heading first. A description that stays is a noun phrase: "Accounts this report includes", not "Here you can choose which accounts…".
- A link or a list entry is the name of what it opens: "Palette generator", not "Palette generator, with a JSON API and an MCP server". What it does is on the page it opens. An overview page says what the thing is in one noun phrase and stops.
- Don't restate the controls ("Use the button below to save") or explain how the software, its files or the page itself is put together: "Your changes are stored in the database and synced every minute", "A version's folder never changes", "This page uses nothing else". When someone has to know how it works to set it up, link a guide named for the task: "How to configure", "Guide for setting up a provider".
- An instruction is one imperative sentence, with its constraints as modifiers: "Paste the API key from the provider's dashboard." No qualifier clause tacked on at the end, and no permissive phrasing such as "a name is enough".
- A field's state goes in its label: "Email (optional)". Help text under a field only gives the format, where to find the value, or what it's used for. A field that can stay empty shows the value it then takes, without how that value was worked out: "Default: 8 GB", not "Leave empty for 8 GB, twice the estimate".
- Buttons and menu items name the action with a verb and its object: "Revoke key", "Export CSV". Not "OK", "Submit" or "Yes".
- An error says what failed, then the cause in words the reader knows, not a code: "Can't apply settings: the game's window isn't open." Add a next step only when the cause doesn't already imply it: "That key was revoked. Create a new one in Settings." When the cause passes on its own, the next step is "Try again": "The clip wasn't exported: the buffer is busy. Try again." No apology, no "Oops", and never "Something went wrong" on its own.
- A status names the current condition, with its cause when there is one, not what will end it: "Paused while minimised", not "Paused" or "Paused until the window is back".
- Confirmation is quiet: "Saved", not "Successfully saved!". No exclamation marks or emoji.
- Labels, buttons and headings use sentence case.

## Behavior

- Every field has a visible label outside it. A placeholder isn't a label: it's gone once the user types.
- Show an action's result where it happened: the row updates, the button changes state. A toast is only for a result the screen can't show.
- A reversible action runs at once and offers undo. Ask for confirmation only before an action that can't be undone, and say what going ahead will delete, how much and from where: "This will permanently delete 4,210 visits from this browser." Each button names what it does, and the one that backs out is "Cancel".
- A control that can't be used says why, next to it. Prefer leaving it enabled and explaining the problem when it's used.

## Checks

The pull request check (see "Housekeeping" in [AGENTS.md](AGENTS.md)) reads the lines a change adds. In the message files it fails on phrases this file bans: "successfully", "Oops", "Something went wrong", "click here", "is enough", "simply", "E-mail", and a message ending in "!". Everything else here is judgment: read the strings on each screen you changed, in place, before handing it over (see "Done means" in [ARCHITECTURE.md](ARCHITECTURE.md)).

In every other TypeScript, JavaScript, Astro, HTML and Rust file it fails on interface text: text between tags, attributes and properties such as `title` and `aria-label`, and strings that read as a sentence. Move the text to a message file and use its key. The check skips tests, logs and error constructors, `code` and `kbd` elements, and elements marked `translate="no"`, such as a wordmark. It also accepts strings stored under a quoted message key (`"list.empty": "No clips"`), for a file that has to carry a copy of its messages. Generate that copy from the message file; don't write it by hand. The check can miss a single word passed as a plain string ("Paused"), so passing doesn't show that every string has a key.

List a source file as a message file only when the page is its own content, such as a personal home page. Never list one to get past the check.

### On GitHub

The workflow names the message files:

```yaml
      - uses: hazylua/agents/checks/pull-request@main
        with:
          messages: |
            src/**/locales/*.json
```

When the check takes a string for interface text and it isn't, the owner can add the `text-approved` label. Don't add it yourself.
