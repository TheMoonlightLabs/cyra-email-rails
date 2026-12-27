import test from "node:test";
import assert from "node:assert/strict";
import { extractOtpAndLinks, RAIL_MATRIX } from "../src/otp_extractor.mjs";

test("extracts real AgentMail 6-digit verification OTP", () => {
  const res = extractOtpAndLinks(
    "Your AgentMail verification code: 495522",
    "Your agent signed up for AgentMail.\nYour verification code is: 495522\nThis code expires in 24 hours."
  );
  assert.equal(res.primary_code, "495522");
  assert.ok(res.codes.includes("495522"));
});

test("extracts verification link and 4-digit PIN", () => {
  const res = extractOtpAndLinks(
    "Confirm your account",
    "Click https://example.dev/auth/verify?token=abc123 or enter PIN: 8391."
  );
  assert.equal(res.primary_code, "8391");
  assert.deepEqual(res.verification_links, ["https://example.dev/auth/verify?token=abc123"]);
});

test("RAIL_MATRIX includes verified working rails and walls", () => {
  assert.ok(RAIL_MATRIX.working.some((r) => r.name === "AgentMail" && r.verified));
  assert.ok(RAIL_MATRIX.walls.some((w) => w.name === "GitHub Signup"));
});
