import assert from "node:assert/strict";
import { test } from "node:test";
import { amountCents, formatCents, lineCents, toCents } from "./money.ts";

test("toCents parses integers and up to two decimal places", () => {
	assert.equal(toCents("0"), 0);
	assert.equal(toCents("12"), 1200);
	assert.equal(toCents("12.5"), 1250);
	assert.equal(toCents("12.05"), 1205);
	assert.equal(toCents("999999.99"), 99999999);
});

test("toCents rejects negative, malformed, or excessive decimals", () => {
	assert.equal(toCents(""), null);
	assert.equal(toCents("-5"), null);
	assert.equal(toCents("12.345"), null);
	assert.equal(toCents("abc"), null);
	assert.equal(toCents("12,50"), null);
});

test("amountCents handles strings, numbers, and nullish values", () => {
	assert.equal(amountCents(null), 0);
	assert.equal(amountCents(undefined), 0);
	assert.equal(amountCents(25), 2500);
	assert.equal(amountCents("19.95"), 1995);
	assert.equal(amountCents("invalid"), 0);
});

test("lineCents multiplies quantity and unit price without float drift", () => {
	assert.equal(lineCents("1", "0.10") + lineCents("1", "0.20"), 30);
	assert.equal(lineCents("2.5", "19.99"), 4998);
	assert.equal(lineCents("3", "33.33"), 9999);
	assert.equal(lineCents(0, "100"), 0);
});

test("formatCents formats integer cents as fixed two-decimal strings", () => {
	assert.equal(formatCents(0), "0.00");
	assert.equal(formatCents(5), "0.05");
	assert.equal(formatCents(1250), "12.50");
	assert.equal(formatCents(100099), "1000.99");
});
