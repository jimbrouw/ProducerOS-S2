import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const ignoredPaths = [
  ".env",
  ".env.local",
  ".env.txt",
  ".env.production",
  ".producer-os/youtube-token.enc.json",
  ".producer-os/test-token",
];

const ignored = execFileSync("git", ["check-ignore", "--stdin"], {
  input: `${ignoredPaths.join("\n")}\n`,
  encoding: "utf8",
}).trim().split("\n").filter(Boolean);

assert.deepEqual(ignored, ignoredPaths, "all local environment and token paths must be ignored");

const example = readFileSync(".env.example", "utf8");
assert.match(example, /^GOOGLE_CLIENT_ID=your-google-oauth-client-id\.apps\.googleusercontent\.com$/m, "the OAuth client ID must remain a placeholder");
assert.match(example, /^GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret$/m, "the OAuth client secret must remain a placeholder");
assert.doesNotMatch(example, /AIza[0-9A-Za-z_-]{20,}|GOCSPX-[0-9A-Za-z_-]+|ya29\.[0-9A-Za-z_-]+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, "the example must not contain credentials");

const paths = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const secretPattern = /AIza[0-9A-Za-z_-]{20,}|GOCSPX-[0-9A-Za-z_-]+|ya29\.[0-9A-Za-z_-]+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/;
const binaryExtensions = /\.(?:ico|png|jpg|jpeg|gif|webp|xlsx|xls|pdf|zip|woff2?)$/i;
const matches = paths.filter((filePath) => !filePath.startsWith("node_modules/") && !filePath.startsWith(".next/") && !filePath.startsWith(".producer-os/") && !binaryExtensions.test(filePath)).filter((filePath) => secretPattern.test(readFileSync(filePath, "utf8")));
assert.deepEqual(matches, [], "workspace files must not contain recognisable Google credentials or private keys");
console.log("Secret-handling checks passed.");
