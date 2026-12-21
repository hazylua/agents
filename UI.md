# Interfaces

Read this before writing anything a user sees or does in an interface: labels, buttons, help text, messages, empty states, dialogs, and how they behave.

## Copy

Every string says something the screen doesn't already show. If the user would lose nothing without a string, cut it.

- Most sections need no description. When one does, it's a noun phrase: "Accounts this report includes", not "Here you can choose which accounts…".
- Don't restate the controls ("Use the button below to save") or describe how the backend works ("Your changes are stored in the database and synced every minute").
- An instruction is one imperative sentence, with its constraints as modifiers: "Paste the API key from your provider's dashboard." No qualifier clause tacked on at the end, and no permissive phrasing such as "a name is enough".
- A field's state goes in its label: "Email (optional)". Help text under a field only gives the format, where to find the value, or what it's used for.
- Buttons and menu items name the action with a verb and its object: "Revoke key", "Export CSV". Not "OK", "Submit" or "Yes".
- An error says what happened and what to do next: "That key was revoked. Create a new one in Settings." No apology, no "Oops", and never "Something went wrong" on its own.
- Confirmation is quiet: "Saved", not "Successfully saved!". No exclamation marks or emoji.
- Labels, buttons and headings use sentence case.

## Behavior

- Every field has a visible label outside it. A placeholder isn't a label: it's gone once the user types.
- Show an action's result where it happened: the row updates, the button changes state. A toast is only for a result the screen can't show.
- A reversible action runs at once and offers undo. Ask for confirmation only before an action that can't be undone, and name what will be lost: "Delete 3 transactions? This can't be undone.", with the buttons "Delete" and "Cancel".
- A control that can't be used says why, next to it. Prefer leaving it enabled and explaining the problem when it's used.

## Checks

The pull request check (see "Housekeeping" in [AGENTS.md](AGENTS.md)) reads the lines a change adds to user-facing message files and fails on phrases this file bans: "successfully", "Oops", "Something went wrong", "click here", "is enough", "simply", "E-mail", and a message ending in "!". Everything else here is judgment: read the strings on each screen you changed, in place, before handing it over (see "Done means" in [ARCHITECTURE.md](ARCHITECTURE.md)).

### On GitHub

The workflow names the message files:

```yaml
      - uses: hazylua/agents/checks/pull-request@main
        with:
          messages: |
            src/**/locales/*.json
```
