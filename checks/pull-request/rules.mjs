const TRAILER = /^\s*(co-authored-by|signed-off-by|claude-session|generated-by|reviewed-by|requested-by)\s*:/i;
const GENERATED_LINE = /^[\W_]*generated (with|by)\b/iu;
const TOOL_NAME = /\b(claude|codex|copilot|cursor|chatgpt|openai|gemini|devin|aider|windsurf|jules)\b|https?:\/\//i;
const OUTSIDE_LINKS = [
  "claude.ai/",
  "claude.com/claude-code",
  "chatgpt.com/",
  "chat.openai.com/",
  "gemini.google.com/",
  "copilot.microsoft.com/",
  "cursor.com/agents",
];

const HOUSEKEEPING = "AGENTS.md, Housekeeping";

export function messageProblems(text, where) {
  const problems = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.replace(/`[^`]*`/g, "");
    const trailer = line.match(TRAILER);
    if (trailer) {
      problems.push(`${where} has a "${trailer[1]}:" trailer. Delete the line (${HOUSEKEEPING}: no trailers).`);
      continue;
    }
    if (GENERATED_LINE.test(line) && TOOL_NAME.test(line)) {
      problems.push(`${where} has a "${raw.trim()}" line. Delete it (${HOUSEKEEPING}: no tool footers).`);
      continue;
    }
    const link = OUTSIDE_LINKS.find((host) => line.toLowerCase().includes(host));
    if (link) {
      problems.push(
        `${where} links to ${link.replace(/\/$/, "")}. Remove links to chats, sessions and the tool that made the change, and write the reason itself (${HOUSEKEEPING}: no outside context).`,
      );
    }
  }
  return problems;
}

export function commitProblems(commit, authorEmails) {
  const where = `Commit ${commit.sha.slice(0, 7)}`;
  const problems = messageProblems(commit.message, `${where}'s message`);
  const email = commit.authorEmail.toLowerCase();
  if (!authorEmails.some((allowed) => allowed.toLowerCase() === email)) {
    problems.push(
      `${where} is authored by ${commit.authorName} <${commit.authorEmail}>. Set user.name and user.email in the repository's git config to the owner (${authorEmails[0]}), then rewrite the branch with \`git rebase --exec 'git commit --amend --no-edit --reset-author' <base>\` and force-push it (${HOUSEKEEPING}: author commits as the owner).`,
    );
  }
  return problems;
}

export function pullRequestProblems({ body, commits, authorEmails }) {
  return [
    ...messageProblems(body ?? "", "The pull request description"),
    ...commits.flatMap((commit) => commitProblems(commit, authorEmails)),
  ];
}
