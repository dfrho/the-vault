import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canGiveFeedback,
  canViewPost,
  checkReview,
  exceedsLeaderCap,
  isCronAuthorized,
  isOwnUploadPath,
  oneLine,
  selectOrphanBlobs,
} from "../src/lib/policy";
import { LEADER_CAP } from "../src/lib/constants";

const author = { id: "u_author", role: "MEMBER" as const };
const other = { id: "u_other", role: "MEMBER" as const };
const admin = { id: "u_admin", role: "ADMIN" as const };
const leader = { id: "u_leader", role: "LEADER" as const };

test("drafts are visible only to their author and admins", () => {
  const draft = { status: "DRAFT", authorId: author.id };
  assert.equal(canViewPost(draft, author), true);
  assert.equal(canViewPost(draft, admin), true);
  assert.equal(canViewPost(draft, other), false);
  assert.equal(canViewPost(draft, leader), false);
});

test("submitted, approved and sent-back entries are visible to every member", () => {
  for (const status of ["SUBMITTED", "APPROVED", "CHANGES_REQUESTED"]) {
    assert.equal(canViewPost({ status, authorId: author.id }, other), true, status);
  }
});

test("drafts take no feedback", () => {
  assert.equal(canGiveFeedback({ status: "DRAFT" }), false);
  assert.equal(canGiveFeedback({ status: "SUBMITTED" }), true);
});

test("a leader can't review their own entry", () => {
  const res = checkReview({ status: "SUBMITTED", authorId: leader.id }, leader.id, "APPROVE", "");
  assert.deepEqual(res, { ok: false, reason: "self" });
});

test("only submitted or sent-back entries can be reviewed", () => {
  for (const status of ["DRAFT", "APPROVED"]) {
    const res = checkReview({ status, authorId: author.id }, leader.id, "APPROVE", "");
    assert.deepEqual(res, { ok: false, reason: "status" }, status);
  }
  for (const status of ["SUBMITTED", "CHANGES_REQUESTED"]) {
    assert.deepEqual(checkReview({ status, authorId: author.id }, leader.id, "APPROVE", ""), { ok: true }, status);
  }
});

test("asking for changes needs a note; approving doesn't", () => {
  const post = { status: "SUBMITTED", authorId: author.id };
  assert.deepEqual(checkReview(post, leader.id, "REQUEST_CHANGES", "   "), { ok: false, reason: "note" });
  assert.deepEqual(checkReview(post, leader.id, "REQUEST_CHANGES", "Add an example."), { ok: true });
});

test("the leader cap is 2 and blocks a third leader", () => {
  assert.equal(LEADER_CAP, 2);
  assert.equal(exceedsLeaderCap(0, 2, LEADER_CAP), false);
  assert.equal(exceedsLeaderCap(1, 1, LEADER_CAP), false);
  assert.equal(exceedsLeaderCap(2, 1, LEADER_CAP), true);
  assert.equal(exceedsLeaderCap(1, 2, LEADER_CAP), true);
  // Removing leaders or adding members never trips the cap.
  assert.equal(exceedsLeaderCap(5, 0, LEADER_CAP), false);
});

test("uploads must sit in the uploader's own folder", () => {
  assert.equal(isOwnUploadPath("u1", "uploads/u1/SKILL.md"), true);
  assert.equal(isOwnUploadPath("u1", "uploads/u2/SKILL.md"), false);
  assert.equal(isOwnUploadPath("u1", "uploads/u1/../u2/x"), false);
  assert.equal(isOwnUploadPath("u1", "uploads/u10/x"), false);
  assert.equal(isOwnUploadPath("u1", "other/u1/x"), false);
});

test("oneLine strips line breaks that could inject email headers", () => {
  assert.equal(oneLine("Title\r\nBcc: someone"), "Title Bcc: someone");
  assert.equal(oneLine("x".repeat(300)).length, 200);
});

test("selectOrphanBlobs keeps referenced, recent and other-database uploads", () => {
  const now = Date.parse("2026-12-03T12:00:00Z");
  const day = 24 * 60 * 60 * 1000;
  const old = new Date(now - 2 * day);
  const recent = new Date(now - 60 * 60 * 1000);
  const blobs = [
    { pathname: "uploads/u1/saved.md", uploadedAt: old },
    { pathname: "uploads/u1/orphan.md", uploadedAt: old },
    { pathname: "uploads/u2/in-progress.md", uploadedAt: recent },
    { pathname: "uploads/someone-elses-db/old.md", uploadedAt: old },
    { pathname: "other/old.md", uploadedAt: old },
  ];
  const users = new Set(["u1", "u2"]);
  assert.deepEqual(selectOrphanBlobs(blobs, new Set(["uploads/u1/saved.md"]), users, now, day), [
    "uploads/u1/orphan.md",
  ]);
});

test("isCronAuthorized fails closed without a strong secret", () => {
  const secret = "s".repeat(32);
  assert.equal(isCronAuthorized(`Bearer ${secret}`, secret), true);
  assert.equal(isCronAuthorized("Bearer wrong", secret), false);
  assert.equal(isCronAuthorized(null, secret), false);
  assert.equal(isCronAuthorized("Bearer ", ""), false);
  assert.equal(isCronAuthorized("Bearer undefined", undefined), false);
  assert.equal(isCronAuthorized("Bearer short", "short"), false);
});
