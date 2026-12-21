import { appendFileSync, readFileSync } from "node:fs";
import { pullRequestProblems } from "./rules.mjs";

const api = process.env.GITHUB_API_URL ?? "https://api.github.com";
const repository = process.env.GITHUB_REPOSITORY;
const token = process.env.GH_TOKEN;
const authorEmails = (process.env.AUTHOR_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim())
  .filter(Boolean);
if (!authorEmails.length) throw new Error("AUTHOR_EMAILS is empty: pass the owner's commit emails as author-emails.");

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const number = event.pull_request?.number;
if (!number) {
  console.log("Not a pull request event; nothing to check.");
  process.exit(0);
}

async function get(path) {
  const response = await fetch(`${api}/repos/${repository}/${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!response.ok) throw new Error(`GET ${path}: ${response.status} ${await response.text()}`);
  return response.json();
}

// GitHub lists at most 250 commits of a pull request:
// https://docs.github.com/en/rest/pulls/pulls#list-commits-on-a-pull-request
async function listCommits() {
  const commits = [];
  for (let page = 1; page <= 3; page++) {
    const batch = await get(`pulls/${number}/commits?per_page=100&page=${page}`);
    commits.push(...batch);
    if (batch.length < 100) break;
  }
  return commits;
}

const pullRequest = await get(`pulls/${number}`);
const commits = (await listCommits()).map((c) => ({
  sha: c.sha,
  message: c.commit.message,
  authorName: c.commit.author?.name ?? "",
  authorEmail: c.commit.author?.email ?? "",
}));

const problems = pullRequestProblems({ body: pullRequest.body, commits, authorEmails });

const escape = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
for (const problem of problems) console.log(`::error title=Housekeeping::${escape(problem)}`);

if (process.env.GITHUB_STEP_SUMMARY) {
  const summary = problems.length
    ? `### Housekeeping: ${problems.length} problem${problems.length === 1 ? "" : "s"}\n\n${problems.map((p) => `- ${p}`).join("\n")}\n`
    : `### Housekeeping: the description and ${commits.length} commit${commits.length === 1 ? "" : "s"} pass\n`;
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
}

console.log(problems.length ? `${problems.length} problem(s) found.` : `Description and ${commits.length} commit(s) pass.`);
process.exit(problems.length ? 1 : 0);
