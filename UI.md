# Interfaces

Read this before writing anything a user sees or does in an interface: labels, buttons, help text, messages, empty states, dialogs, and how they look and behave.

## Copy

People read a screen while they're busy with something. Before you write a string, name what they're doing there: picking a version, fixing a field, waiting for an export. Keep the string only if it changes what they do or choose next. Otherwise leave the space empty, even if the string is true.

Then look at the rest of the screen. If it already shows what the string says, drop the string: the new row is in the table, the list is visibly sorted by date, the total is in the last row. If it doesn't, try showing it before you explain it. A last row that says "4 more shops" with their total beats a note that the table is cut off, and an export option that shows the length of the file it would make doesn't need a sentence about rounding. If showing it takes more than a small change to the screen, suggest that when you hand the work over.

### How it sounds

Read "How it sounds" in [AGENTS.md](AGENTS.md) first. All of it applies here, and the person you're saying the line to is looking at the screen with you. Two examples from interfaces:

| Not this | This |
| --- | --- |
| A folder named by a version never changes. The folder above it holds the current release. | Two links, "Latest release" and "Version 2.1". If someone could still pick wrong: "Use a version's folder if you don't want updates." |
| Drafts are private. Publishing makes a page public. | Only you can see this page until you publish it. |

Don't add what the reader can finish alone: "Settings applied but not saved" doesn't need "so they end with this session".

Don't turn everything into a command. Use one when there's something to do, and just say it when there's a limit or a consequence to know about. "You" is fine wherever you'd say it out loud, but don't reassure ("Don't worry, nothing was lost") or explain why the software works the way it does.

Place decides too. Next to an Archive button, "Archived invoices still count in the yearly total" is worth knowing before the click. Under a page title it's narration.

### What goes where

- **Titles and empty states** name the thing, the action or the state: "New workspace", "No invoices". Not a question, and not how the list fills up.
- **Links and list entries** are the name of what they open: "Invoice template", not "Invoice template, with every field filled in".
- **A description** is rarely needed. Read the heading and the controls without it. If you can't name a mistake someone would make, cut it. If you can, try a clearer heading first.
- **How it works inside** stays out, and so does how the page is put together. If setup needs it, link a guide: "How to set up a provider".
- **Fields** carry their state in the label: "Email (optional)". Help text gives the format, where to find the value or what it's for. A field that can stay empty shows what it falls back to: "Default: 30 days".
- **Buttons** are a verb and its object: "Revoke key", not "OK" or "Yes".
- **Errors** say what failed, then why: "The invoice wasn't sent: that address doesn't exist." Leave out what that means for them, because they know what "wasn't sent" is. Add a next step only when the cause doesn't make it obvious, or "Try again" when waiting is enough. An error under a field can just say what the field accepts: "Enter a whole number from 1 to 30."
- **Causes** say what happened, not your reading of it. Pass on what came back: "HTTP 503" or "the bank asked for a code", not "the bank isn't available right now". Use plainer words only while they stay true: if a server answered without a calendar, that's "no calendar at that address", not "no server at that address". When different causes end in the same failure, give each its own text. If you don't know the cause, say only what failed.
- **Statuses** say what's going on now and why: "Paused while offline", not what will end it.
- **Confirmations** are quiet: "Saved". No "successfully", exclamation marks, emoji, apologies or "Oops".
- Use sentence case.

## Behavior

- Every field has a visible label outside it. A placeholder isn't a label: it's gone once the user types.
- Show an action's result where it happened: the row updates, the button changes state. A toast is only for a result the screen can't show.
- A reversible action runs at once and offers undo. Ask for confirmation only before an action that can't be undone, and say what it will delete, how much and from where: "This will permanently delete 48 photos from this phone." Naming the place is enough: leave out what stays, where else there's a copy and what the buttons already offer. Each button names what it does, and the one that backs out is "Cancel".
- A control that can't be used says why, next to it. Prefer leaving it enabled and explaining the problem when it's used.

## Components

This applies when the project follows a design system. A component's spec says how it looks and behaves everywhere, so when you're asked to change a component, its spec changes too, as long as the change fits the design system. If only the app changes, other projects never get the change, and the next update of the design system can undo it. The same goes for a pattern: a whole screen or arrangement the design system describes.

1. **Read the spec first.** If it already says what you were asked for, the app draws it wrong: fix the app and leave the spec alone.
2. **Otherwise, check that the change fits the design system**: its principles, its rules and how its other components look. If it doesn't, keep it out of the spec. Before you build it, tell the owner which principle or rule it breaks and suggest the closest version that fits. If they still want it as asked, it stays in the app as a difference.
3. **If it fits, change the spec in the same task**, even when the request names one app or one screen. Follow the design system's own instructions for its examples, checks and version. Change the component itself when the request is about how it looks in general. Add a variant when only some uses need the new look, and say which you did. If the component doesn't exist there yet, add it.
4. **Then update the app to that version**, with every breaking change since the version it was on, and draw the component from the spec. Don't leave an override in the app that does the same thing. You can prepare the app's change while the spec's is in review, but merge it after the new version is released.

While you're only showing options, keep them out of the spec. Add only the one the owner picks.

Some changes belong to the app alone: where a component sits on a screen, unless a pattern sets that, which of its variants the screen uses, and its words and data. A component can also differ from its spec on purpose, because the change doesn't fit the design system, the owner said it's only for this app, or the platform can't draw it. Naming the app isn't enough: "make the dialogs in notes wider" changes the spec, "make them wider only in notes" doesn't. Write the difference down with its reason where the project lists its differences from the design system, or in its README if there's no such list.

When you hand the work over, link the spec change in your message. If you didn't change the spec, say why: it already said this, the change doesn't fit the design system, or it's only for this app. If you can't reach the design system's repository, make the change in the app, list it as a difference until the spec has it, and tell the owner exactly what the spec needs.

## Checks

The pull request check (see "Housekeeping" in [AGENTS.md](AGENTS.md)) reads the lines a change adds. In the message files it fails on phrases this file bans: "successfully", "Oops", "Something went wrong", "click here", "is enough", "simply", "E-mail", and a message ending in "!". Everything else here is judgment, and the person who wrote a line can't judge it well, because they already know what it means.

Before you hand new text over (see "Done means" in [ARCHITECTURE.md](ARCHITECTURE.md)), have each line read by someone who didn't write it, such as a new agent with no history. Give them this file, "Writing" from [AGENTS.md](AGENTS.md), the line, the screen it's on and what the person is doing there, and ask for keep, change or cut. Check every change against what the code does before you take it: a reviewer can make a fact up. If there's nobody to ask, list the new lines with their screens when you hand the change over.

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
