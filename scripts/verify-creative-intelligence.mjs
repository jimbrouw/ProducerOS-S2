import assert from "node:assert/strict";
import {
  largestRetentionShift,
  retentionAt,
} from "../lib/creative-intelligence.ts";
import {
  buildYouTubeAuthorizationUrl,
  classifyOAuthCallback,
  createOAuthState,
  isValidOAuthState,
  isTokenExpired,
  safeOAuthFailure,
  youtubeScopes,
} from "../lib/youtube-oauth.ts";
import { parseVideoPerformanceRows } from "../lib/analytics-parser.ts";
import { safeYouTubeProviderFailure } from "../lib/provider-errors.ts";
import { captionTextToPlainText } from "../lib/caption-text.ts";

const points = [
  { seconds: 0, percentage: 100 },
  { seconds: 10, percentage: 80 },
  { seconds: 20, percentage: 92 },
];

assert.equal(retentionAt(points, 10), 80, "uses exact retention evidence");
assert.equal(retentionAt(points, 5), 90, "interpolates between normalized retention points");
assert.equal(retentionAt(points, 25), null, "does not invent evidence outside the curve");

const shift = largestRetentionShift(points);
assert.ok(shift, "identifies a retention shift");
assert.equal(shift.change, -20, "selects the largest absolute retention shift");

const state = createOAuthState();
assert.equal(isValidOAuthState(state, state), true, "accepts the matching OAuth CSRF state");
assert.equal(isValidOAuthState(state, `${state}changed`), false, "rejects a mismatched OAuth CSRF state");
assert.equal(classifyOAuthCallback({ providerError: "access_denied", expectedState: state, receivedState: state, code: "code" }), "denied", "classifies denied consent without retaining provider detail");
assert.equal(classifyOAuthCallback({ expectedState: state, receivedState: `${state}changed`, code: "code" }), "state", "classifies a mismatched callback state");
assert.equal(classifyOAuthCallback({ expectedState: state, receivedState: state, code: null }), "missing-code", "classifies a callback without an authorization code");
assert.equal(classifyOAuthCallback({ expectedState: state, receivedState: state, code: "code" }), null, "accepts a valid callback shape");
assert.equal(isTokenExpired("2026-07-16T12:00:00.000Z", Date.parse("2026-07-16T12:00:01.000Z")), true, "marks an expired token explicitly");
assert.equal(isTokenExpired("2026-07-16T12:00:00.000Z", Date.parse("2026-07-16T11:59:59.000Z")), false, "keeps a future token connected");
const authorizationUrl = buildYouTubeAuthorizationUrl({
  clientId: "client-id-for-test",
  clientSecret: "server-only-test-secret",
  redirectUri: "http://localhost:3000/api/integrations/youtube/callback",
  encryptionKey: Buffer.alloc(32),
}, state);
assert.equal(authorizationUrl.searchParams.get("response_type"), "code", "uses the OAuth authorization-code flow");
assert.equal(authorizationUrl.searchParams.get("state"), state, "includes the CSRF state in the authorization URL");
assert.equal(authorizationUrl.searchParams.get("scope"), youtubeScopes.join(" "), "requests only the read-only YouTube scopes");
assert.equal(safeOAuthFailure("denied"), "Google authorisation was denied or cancelled.", "uses a redacted provider failure category");
assert.doesNotMatch(safeOAuthFailure("exchange"), /access_token|refresh_token|code=|secret=/i, "does not persist provider error payloads");
assert.equal(safeYouTubeProviderFailure("YouTube Reporting API", "report listing", 403), "YouTube Reporting API access is blocked or expired for the connected channel.", "redacts Reporting provider detail on blocked responses");
assert.doesNotMatch(safeYouTubeProviderFailure("YouTube Analytics API", "performance retrieval", 500), /access_token|refresh_token|secret|provider/i, "generic API failures do not expose provider payloads");
assert.equal(captionTextToPlainText("WEBVTT\n\n00:00.000 --> 00:01.000\n<00:00:00.000>Hello <b>world</b>"), "Hello world", "normalizes owned VTT captions without preserving timing markup");

const parsedLiveRows = parseVideoPerformanceRows({
  columnHeaders: [
    { name: "video" },
    { name: "views" },
    { name: "estimatedMinutesWatched" },
    { name: "averageViewDuration" },
    { name: "averageViewPercentage" },
  ],
  rows: [["abc123", 1200, 645.5, 32, 48.7]],
});
assert.deepEqual(parsedLiveRows, [{ videoId: "abc123", views: 1200, estimatedMinutesWatched: 645.5, averageViewDuration: 32, averageViewPercentage: 48.7 }], "maps named Analytics columns without assuming a fixed column order");
assert.deepEqual(parseVideoPerformanceRows({ columnHeaders: [{ name: "views" }], rows: [[100]] }), [], "does not invent video identities when Analytics omits the video dimension");

console.log("Creative intelligence and OAuth boundary checks passed.");
