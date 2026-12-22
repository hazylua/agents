# Architecture

How to write and change code in this repo. The user's instructions for the current task override this file. In an existing codebase, its established conventions override the style rules here (see "Existing code").

## Principles

- **KISS.** Write the simplest code that solves the task. No speculative options, extension points or abstractions for needs nobody has stated.
- **DRY applies to knowledge, not text.** A business rule, constant or decision lives in exactly one place. Code that only looks alike, but would change for different reasons, stays separate. Wait for the third occurrence before extracting a shared helper.
- **Modular means easy to extend later, not pre-extended.** Small pieces with clear inputs and outputs, combined at the call site.
- **Search before you write.** Before adding a helper, type or constant, look for an existing one. Duplicated utilities are the most common DRY failure.

## Structure: domain buckets

Organize code by what it's about, not by technical role. Each domain or feature gets a folder (a "bucket") that holds everything for that domain.

```
src/
  invoices/            # one bucket per domain or feature
    types              # domain data shapes
    rules              # pure logic: calculations, validation, decisions
    flows              # one per business action: load, decide, save
    store              # persistence: database, files, cache
    handlers           # entry points: HTTP routes, CLI commands, jobs, event listeners
    wire               # request/response shapes of a public API
    invoices.test
    index              # the bucket's public surface
  customers/
  erp/                 # one bucket per external system, exposing functions in your terms
  shared/              # code with no domain knowledge: dates, money formatting, HTTP client
  app/                 # startup and wiring: reads config, connects buckets
```

File names are examples; use the language's conventions (`index.ts`, `__init__.py`, `mod.rs`). A small bucket can be a single file. Split a file when it gets hard to scan, not in advance.

These pieces are the Clean Architecture layers, kept inside the bucket: `types` and `rules` are the domain, `flows` is the application layer, and `store`, `handlers` and `wire` are infrastructure. Dependencies point inward: infrastructure may import flows and domain, flows may import the domain, and the domain imports neither. If you prefer the layer names, use them as the bucket's sub-folders (`invoices/domain/`, `invoices/application/`, `invoices/infrastructure/`). What matters is domain first, layer second: the top level never splits by layer.

Dependency rules:

- `rules` has no side effects: no database, network, filesystem, clock or randomness. Pass those values in.
- Buckets import each other only through `index`. Nothing reaches into another bucket's internals.
- No cycles between buckets. If two buckets need each other, the shared part is probably its own bucket.
- `shared/` never imports from a domain bucket. Code that needs domain knowledge belongs in that domain.
- `app/` is the only place that knows about every bucket.
- Name buckets after the domain (`invoices`, `auth`), never after a role (`controllers`, `services`, `models`, `utils`, `helpers`).
- A bucket that outgrows a flat folder splits into sub-buckets (`invoices/taxes/`), each with its own `index` and the same rules.
- Check these rules with a tool so they don't erode: Spring Modulith or ArchUnit (Java), dependency-cruiser (JS/TS), import-linter (Python). If the project has architecture tests, run them before finishing.

Flows and boundaries:

- A flow is one business action, named after it (`issueInvoice`, `approveDailyPrice`). It loads data through `store` or other buckets, calls `rules`, and saves the result. A bucket's list of flows should read like a list of what the system does.
- Handlers parse input, call one flow and format the output. A plain read can go from handler to `store`; don't write a flow that only forwards.
- A flow opens the transaction and passes it down. `store` functions never open their own.
- A workflow that spans buckets is run by the bucket that owns the outcome, calling the others through their `index`. When another bucket only reacts (send an email, sync the ERP), publish an event instead of calling it. If losing that reaction is unacceptable, write the event to an outbox table in the same transaction.
- Request and response shapes live in `wire` and are mapped in the handler, so a change to a domain type doesn't break clients. One mapping per boundary (wire to domain, domain to storage), with no intermediate Input/Output copies. Internal tools with no outside clients can skip `wire`.
- Each external system gets its own bucket that exposes functions in your domain's terms. Nothing outside it sees the system's API shapes.

## Functional first

- Data is plain: records, structs, typed objects. Behavior is functions that take data and return data.
- Keep a pure core and push effects to the edges. `rules` decides; `handlers` and `store` do I/O.
- Immutable by default. Return new values instead of mutating arguments. Local mutation inside a function is fine when it's clearly simpler or measurably faster.
- Model states and variants as tagged unions (or enums with data) and branch on them, not as class hierarchies with overridden methods.
- Pass dependencies as arguments: a function, or a record of functions. Wire them in `app/`. No DI containers or service locators unless the codebase already uses one.
- Expected failures (not found, invalid input, conflict) are return values: result types, error returns, or the language's equivalent. Exceptions are for bugs and broken infrastructure. Handle an error where something can be done about it; never swallow one.

Classes are fine when:

- the language or framework requires one, or
- something owns long-lived state with invariants to protect: a connection pool, a cache, a device handle.

Even then, use composition. No inheritance for code reuse, and at most one level when a framework forces a base class. A class with no state is a module of functions; write it as one. Add an interface only at a real boundary with two or more implementations (a test fake counts).

## Easy to navigate

Every layer of indirection has to earn its place. Go-to-definition should land on code that does the work.

- No ceremonial patterns: MVVM, MVC folder layers, Repository → Service → Manager chains, factories for objects with one constructor, mediator/CQRS plumbing, interface + Impl pairs with a single implementation. Don't introduce them even when a framework's docs treat them as standard.
- Delete pass-through functions that only forward their arguments.
- UI: a component lives in the bucket of the feature it shows. State is plain data, and changes go through named functions (actions, reducers) in the same bucket. The component reads state and calls those functions. No view-model classes mirroring the view.
- Prefer direct calls over reflection, string-keyed lookups, decorators or event buses that hide control flow. A lookup table of functions is fine when it replaces an `if/else` or `switch` that keeps growing.
- A file's name tells you what's in it. At most one level of re-exports (the bucket's `index`).

## Clean code

Robert Martin's rules on naming, functions and error handling apply. His class-design and OOP pattern advice doesn't; the functional rules above take precedence.

- Names reveal intent and are searchable. No noise words (`Data`, `Info`, `Manager`, `Processor`, `Helper`, `Util`) and no hype prefixes (`Enhanced`, `Advanced`, `Smart`). Booleans read as questions: `isPaid`, `hasTaxId`.
- A function does one thing at one level of abstraction. Keep functions short, but don't split one just to shorten it. Split when a piece has its own name and its own reason to change.
- Three parameters at most. Group more into a record.
- No boolean parameters that switch behavior; write two functions.
- A function either returns information or changes something, not both. No hidden side effects.
- Early returns over nested conditions.
- Return empty collections, not null.
- Pick one word per concept: find, get or fetch, not all three for the same operation. Same for the language of names: don't mix create and criar.

## Extending without breaking

- Before changing a function, type or file another bucket imports, find its callers. If the change alters behavior for any of them, add a new function, or an optional parameter that defaults to the old behavior.
- Extend by adding: a new case in a union, a new entry in a lookup table, a new function in the bucket. Don't bend shared internals to fit one new caller.
- Keep each bucket's public surface small. Anything not exported can change freely.
- Data shapes grow with optional fields. Renaming or removing a field is a breaking change, and stored data needs a migration.
- Existing tests are the contract. If one has to change for your code to pass, that's a breaking change: say so and explain why.

## Internationalization

Every project supports multiple languages from the start. The default language is English unless the task or project names another.

- User-facing text (labels, messages, emails, notifications, errors shown to users) lives in per-locale message files, looked up by keys prefixed with the owning bucket (`invoices.overdueNotice`). Never hard-code it in components, handlers or `rules`.
- The default language's file has every key and is the fallback when a translation is missing.
- `rules` and `flows` return data and error codes, not display text. Handlers and UI components translate at the edge, using the locale from the request or the user's settings.
- Build messages with placeholders and plural rules (`{count} invoices overdue`), never by concatenating fragments; word order differs between languages. Format dates, numbers and currency with locale-aware APIs (`Intl`, `java.time.format`, `NumberFormat`).
- Spring: `MessageSource`, with `messages.properties` holding the default language and `messages_pt_BR.properties` and so on for the others. Set `spring.messages.fallback-to-system-locale=false` so a server whose OS locale is Portuguese still falls back to the default file. TypeScript and React: i18next, unless the project already uses another library.
- The words in the message files follow [UI.md](UI.md).
- Logs, exception messages meant for developers, and code stay untranslated.
- An existing project without message files gets them with the first text a change adds or edits. Move that text, and mention the rest once; move the rest only when asked (see "Existing code").
- The pull request check fails when a change adds interface text outside the message files (see "Checks" in [UI.md](UI.md)).

## Tests

- Pure `rules` get plain unit tests with no mocks. If a test needs a mock, the logic probably has an effect mixed in; move the effect out.
- `store` and `handlers` get a few integration tests against real or in-memory implementations.
- Cover realistic edge cases: empty input, a single item, boundaries (zero, negative, max), missing optional data, duplicates, malformed input from outside. Skip states the types already make impossible.
- Tests live with their bucket: next to the code, or in the same package of the test tree when the build expects that (Maven, Gradle). Test names state the behavior: `rejects invoice with negative total`.

## Done means

A change is done when you have evidence that it works, not when it compiles or when the tests you wrote pass.

- **One verify command runs every check:** types, lint, format, boundaries and tests. CI runs the same command on every pull request. Run it before you hand a change over and fix what it reports. A project without one gets one.
- **Run what you changed the way its users will:** call the endpoint, run the command, open the page and use it. Read the real result, not a log line saying it worked.
- **Look at anything a person sees.** Check each changed screen at a phone width and a desktop width, in every theme the app has, and hand the screenshots over with the change.
- **Say what you ran and what you saw** when you hand the change over. Name any check you couldn't run and why. A skipped check never counts as passed.

For web projects, the commands and the browser checks are in "Done means" in the [web starter stack](stacks/web.md).

## Language notes

Rust:

- A bucket is a module. Its `pub` items are the `index`; everything else stays private.
- Data is structs and enums with data. Behavior is free functions or `impl` blocks on that data. Add a trait only when a second implementation exists (a test fake counts).
- Expected failures are `Result` with an error enum per bucket. No `unwrap()` outside tests. Where a value can't be missing, use `expect` with the reason as its message, so the reason is in the code and in the panic.
- Tauri commands are handlers: they parse input, call a flow and return. No logic in them.

TypeScript and React:

- New web projects start from the [web starter stack](stacks/web.md): an Astro core with the tooling that checks these rules, plus modules (server, database, React, charts and others) added as the project needs them. Use it unless the task names another stack.
- A bucket is a folder whose `index.ts` exports its public surface. No imports into another bucket's files; enforce it with dependency-cruiser or ESLint's `no-restricted-imports`.
- Data is `type`s and discriminated unions. No classes unless a library requires one.
- Validate untrusted input (HTTP bodies, files, IPC messages) against a schema in the handler, before it reaches a flow.

C++ and Lua (game mods):

- The game is an external system with its own bucket. Hooks copy what they need into your own structs or tables and call plain functions; game objects never leave that bucket.
- C++: a bucket is a folder and a namespace. Its header is the `index`; internals go in the `.cpp` or an anonymous namespace.
- Lua: a bucket is a module file that returns a table, and that table is its `index`. Everything else is `local`. REFramework `sdk` calls stay in the game bucket.

## Scope

- Stay within the task. Don't fix unrelated bugs, refactor, reformat or edit comments in code you weren't asked to touch. "Leave it cleaner than you found it" applies only to code you're already changing.
- If you notice an unrelated bug, security issue or risky code, list it briefly at the end instead of fixing it.
- A comment on code you change is part of your change: delete it unless "Comments" allows it, and keep the ones it allows accurate.
- If the task can't be done cleanly without touching something outside its scope, make the smallest change that works and call it out.

## Existing code

- In an established codebase, match its conventions: naming, folder structure, patterns, error handling. Apply these rules to new code within those conventions.
- Don't restructure existing code toward these rules unless asked. If the codebase uses layered folders, MVVM or deep class hierarchies, mention the mismatch once and follow the existing style.
- New projects and new self-contained modules follow this file in full.

## Comments

Say it in code. A name, a type, a smaller function or a test carries what a comment would only describe, and it can't go stale or be copied into the next change as a pattern. Write a comment only for:

- A license or copyright header.
- A constraint from outside the code that the code can't show: a platform limit, a library or vendor quirk, a protocol or spec rule. Link where it's documented.
- A doc comment on the public API of a package other projects import, saying what the code's users can't see from the signature: behavior, failure cases, units. A bucket's `index` inside an app isn't a public API.
- A directive or note a tool reads or requires: a type pragma, a lint suppression with its reason, Rust's `// SAFETY:` on an `unsafe` block.

Nothing else. That rules out:

- Narration of what the code does, and doc comments that repeat a name or a type. `/** "YYYY-MM" */ month: string` becomes `month: YearMonth`.
- Notes about the task, the fix, or what the code used to do. They go in the commit message.
- Reasons for a design choice in your own code. Make the choice visible in the code, or pin it with a test whose name states it, and explain it in the commit message.
- Justifications for a workaround. Fix the cause; when the cause is outside the code, it's a constraint, so link it.
- Banners and section dividers, commented-out code, and TODOs. Finish the work, or say what's left in the pull request.

A surprise in your own code is a design problem: rename, restructure or test until it isn't one.

The pull request check (see "Housekeeping" in [AGENTS.md](AGENTS.md)) fails on comments a change adds outside this list. It takes a comment with a link for an outside constraint, so link the constraint itself, not a page that only sounds related. It doesn't check comments already in the code: delete those as you change the code around them, and leave the rest alone (see "Scope").

### On GitHub

- The workflow names the files that are a public API, where doc comments are allowed, and the files the check skips, such as generated or vendored code:

```yaml
      - uses: hazylua/agents/checks/pull-request@main
        with:
          public-api: |
            packages/ui/src/**
          ignore: |
            src/generated/**
```

- Only the owner adds the `comments-approved` label to a pull request, which turns its comment errors into warnings. Agents never add it.
