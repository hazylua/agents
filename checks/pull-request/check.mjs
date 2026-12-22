import { appendFileSync, readFileSync } from "node:fs";
import { commentProblems } from "./comments.mjs";
import { copyProblems } from "./copy.mjs";
import { canHoldText, hardCodedProblems } from "./hard-coded.mjs";
import { pullRequestProblems, withoutCloudFooter } from "./rules.mjs";

const messages = JSON.parse(readFileSync(new URL("messages.json", import.meta.url), "utf8"));

const COMMENTS_APPROVED = "comments-approved";
const TEXT_APPROVED = "text-approved";
const DOWNLOADS_AT_ONCE = 10;

const api = process.env.GITHUB_API_URL ?? "https://api.github.com";
const repository = process.env.GITHUB_REPOSITORY;
const token = process.env.GH_TOKEN;
const list = (value) =>
  (value ?? "")
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
const authorEmails = list(process.env.AUTHOR_EMAILS);
if (!authorEmails.length) throw new Error("AUTHOR_EMAILS is empty: pass the owner's commit emails as author-emails.");

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const number = event.pull_request?.number;
if (!number) {
  console.log("Not a pull request event; nothing to check.");
  process.exit(0);
}

function request(path, { accept = "application/vnd.github+json", ...init } = {}) {
  return fetch(`${api}/repos/${repository}/${path}`, {
    ...init,
    headers: {
      accept,
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "x-github-api-version": "2022-11-28",
    },
  });
}

async function get(path) {
  const response = await request(path);
  if (!response.ok) throw new Error(`GET ${path}: ${response.status} ${await response.text()}`);
  return response.json();
}

async function getPages(path, maxPages) {
  const items = [];
  for (let page = 1; page <= maxPages; page++) {
    const batch = await get(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items;
}

async function getSource(filename, ref) {
  const path = `contents/${filename.split("/").map(encodeURIComponent).join("/")}?ref=${ref}`;
  const response = await request(path, { accept: "application/vnd.github.raw+json" });
  if (!response.ok) throw new Error(`GET ${path}: ${response.status} ${await response.text()}`);
  return response.text();
}

async function findHardCoded(files, ref) {
  const problems = [];
  for (let i = 0; i < files.length; i += DOWNLOADS_AT_ONCE) {
    const batch = files.slice(i, i + DOWNLOADS_AT_ONCE);
    const found = await Promise.all(batch.map(async (file) => hardCodedProblems(file, await getSource(file.filename, ref))));
    problems.push(...found.flat());
  }
  return problems;
}

// GitHub lists at most 250 commits and 3,000 files of a pull request:
// https://docs.github.com/en/rest/pulls/pulls#list-commits-on-a-pull-request
const pullRequest = await get(`pulls/${number}`);
let body = pullRequest.body ?? "";
const notes = [];
const cleaned = withoutCloudFooter(body);
if (cleaned !== null) {
  const response = await request(`pulls/${number}`, { method: "PATCH", body: JSON.stringify({ body: cleaned }) });
  if (response.ok) {
    body = cleaned;
    notes.push("Deleted the footer that Claude Code cloud sessions append to the description.");
  } else {
    const warning = `Couldn't delete the footer that Claude Code cloud sessions append (${response.status}). Give the workflow \`pull-requests: write\` so the check can delete it.`;
    console.log(`::warning title=Housekeeping::${warning}`);
    notes.push(warning);
  }
}
const commits = (await getPages(`pulls/${number}/commits`, 3)).map((c) => ({
  sha: c.sha,
  message: c.commit.message,
  authorName: c.commit.author?.name ?? "",
  authorEmail: c.commit.author?.email ?? "",
}));
const files = await getPages(`pulls/${number}/files`, 30);

const housekeeping = pullRequestProblems({ body, commits, authorEmails });
const comments = commentProblems(files, {
  publicApi: list(process.env.PUBLIC_API),
  ignore: list(process.env.IGNORE),
});
const messageFiles = list(process.env.MESSAGES);
const copy = copyProblems(files, messageFiles);
const hardCoded = await findHardCoded(
  files.filter((file) => file.patch && canHoldText(file, { messages: messageFiles, ignore: list(process.env.IGNORE) })),
  pullRequest.head.sha,
);
const hasLabel = (name) => pullRequest.labels.some((label) => label.name === name);
const commentsApproved = hasLabel(COMMENTS_APPROVED);
const textApproved = hasLabel(TEXT_APPROVED);

const escape = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
for (const problem of housekeeping) console.log(`::error title=Housekeeping::${escape(problem)}`);
const level = commentsApproved ? "warning" : "error";
for (const p of comments.problems) {
  console.log(
    `::${level} file=${p.file},line=${p.line},endLine=${p.endLine},title=Comment::${escape(`Say this in code (a name, a type, a test) or delete it: "${p.text}"`)}`,
  );
}

for (const p of copy) {
  console.log(`::error file=${p.file},line=${p.line},title=UI copy::${escape(`${p.fix} (UI.md)`)}`);
}

for (const p of hardCoded) {
  console.log(
    `::${textApproved ? "warning" : "error"} file=${p.file},line=${p.line},endLine=${p.endLine},title=${messages["hardCoded.title"]}::${escape(messages["hardCoded.annotation"].replace("{text}", () => p.text))}`,
  );
}

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const lines = [`### Housekeeping: ${housekeeping.length ? plural(housekeeping.length, "problem") : "passes"}`];
if (housekeeping.length) lines.push("", ...housekeeping.map((problem) => `- ${problem}`));
if (notes.length) lines.push("", ...notes);
const approval = commentsApproved ? `, allowed by the ${COMMENTS_APPROVED} label` : "";
lines.push("", `### Comments: ${comments.problems.length ? `${plural(comments.problems.length, "added comment")}${approval}` : "passes"}`);
if (comments.problems.length) {
  lines.push(
    "",
    "A comment is allowed only for a license header, a constraint from outside the code with a link to it, a doc comment on the public API the workflow names, or a directive a tool reads. Say anything else in code, or in the commit message (ARCHITECTURE.md, Comments).",
    "",
    ...comments.problems.map((p) => `- \`${p.file}:${p.line}\` ${p.text}`),
  );
}
if (copy.length) {
  lines.push("", `### UI copy: ${plural(copy.length, "problem")}`, "", ...copy.map((p) => `- \`${p.file}:${p.line}\` ${p.fix}`));
}
if (hardCoded.length) {
  const allowed = textApproved ? `, allowed by the ${TEXT_APPROVED} label` : "";
  lines.push(
    "",
    `### ${messages["hardCoded.title"]}: ${plural(hardCoded.length, "problem")}${allowed}`,
    "",
    messages["hardCoded.rule"],
    "",
    ...hardCoded.map((p) => `- \`${p.file}:${p.line}\` ${p.text}`),
  );
}
if (comments.skipped.length) {
  lines.push("", `Not checked, because GitHub sends no diff for them: ${comments.skipped.map((f) => `\`${f}\``).join(", ")}`);
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
console.log(lines.join("\n"));

const failed =
  housekeeping.length > 0 ||
  copy.length > 0 ||
  (hardCoded.length > 0 && !textApproved) ||
  (comments.problems.length > 0 && !commentsApproved);
process.exit(failed ? 1 : 0);
