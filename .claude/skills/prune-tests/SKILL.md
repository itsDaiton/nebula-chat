---
name: prune-tests
description: Remove every test that guards no behavior from a package. Use when the user wants tests pruned or cleaned up, coverage padding removed, or duplicate, tautological or implementation-coupled tests deleted.
---

# Prune tests

**Never test what the code doesn't do.**

Prune every test that guards no behavior.

**The name-the-regression rule.** A test survives only if you can name, in one line, a realistic regression it catches that no other test catches. Otherwise prune it. Borderline cases follow this rule.

What a good test is and where tests go: the `tdd` skill. This skill is its cleanup counterpart.

## 1. Find what each test depends on

Keep a test only if it depends on the intended behavior: it should change only when that behavior changes, and fail only when it regresses.

If another test already guards the same behavior, prune the copy.

Prune tests that depend on:

**The past:** it asserts that removed code stays gone. Bringing it back would be a decision, not a regression.

For example:

- A feature was removed, and tests assert it's gone.
- A module was moved, and a test asserts it's absent from its old path.

**Nothing:** no change to the code can make it fail, so it has no reason of its own to change.

For example:

- It tests the browser: a `<button>` renders, or a click event fires. The browser is already tested.
- It mocks the unit under test, then asserts what the mock returns.
- It asserts what the type system already guarantees.

**The implementation:** it changes whenever the code does, even when behavior didn't.

For example:

- The expected value is derived from the same logic as the code, so a wrong result still passes.
- It asserts private state, internal call order, or which helper was invoked.

**A duplicate:** another test already guards the same rule, often at another layer.

Also prune **production code that exists only for tests**: exports and injection parameters no production caller uses.

## 2. Prune

- Delete every test that isn't anchored to intended behavior.
- Where one also covers behavior something relies on, rewrite it against that behavior instead.
- Delete production code that only existed for the tests you removed.

## Interpretation

1. **Browser and library behavior.** If our code decides what appears, it is behavior: conditional rendering, an error banner when a query fails, admin nav hidden from non-admins, Send disabled while streaming, a click that leads to a state change the user can see. If React, the browser or a library decides it, prune it: a primitive rendering or opening, focus traps, keyboard navigation, a click calling a handler prop passed straight through, a static label from props, `type="submit"` submitting a form.
2. **Mock calls.** A `toHaveBeenCalledWith` on a mock is behavior when it crosses an outbound boundary that is the effect itself: a repository write, a BullMQ enqueue, a Redis publish, an email send, an outbound fetch. A call on an in-app helper or collaborator is implementation. When a test asserts both the response and an internal call, keep the response assertion and drop the call assertion.
3. **Which duplicate survives.** The module that implements a rule owns its tests. Each caller keeps one wiring test showing it delegates: the access-gate matrix lives in the gate's test and each route asserts one denied case; query-schema primitives live in their own tests and each route asserts one rejection; the streaming unit suites own parse, apply, reconnect and invalidate, and `useChatStream` keeps wiring only. A caller-level test survives in full only when no lower test owns the rule.
4. **Tooling is a survivor.** Don't re-test an invariant that `dependency-cruiser`, `knip`, `skills:check` or `catalog:stamp` already enforces in CI. An invariant no tool enforces stays, for example "every route declares its access level".
5. **Type tests.** `@ts-expect-error` / `expectTypeOf` tests of a lib's exported API are behavior: the type signature is the public contract. Prune their runtime "the bad value passes through" halves. Prune type assertions on app-internal code.
6. **Table tests over data lists.** A test that iterates a data list (catalog Models, log levels, roles) shrinks to one accepted member and one rejected value. `catalog:stamp` and the data's own contracts tests guard the data itself.
7. **Past.** Delete tests that only assert that removed code, routes, fields or UI stay gone. One exception: if real callers still send a retired field, "accepts a payload carrying the retired field" is current behavior; rewrite it, don't delete it.
8. **Production code that exists only for tests.** Remove `export`s and injection parameters no production caller uses. Tests use `vi.useFakeTimers()` instead of injected delays, and assert stored data under a literal storage key: a key rename silently loses users' stored data, so the literal is the intended guard. A lib's dedicated testing subpath (such as `@nebula-chat/otel/testing`) and `src/test/` folders are test infrastructure, not production code; accessors or exports added for a single test are pruned.
9. **Styling.** Tailwind classNames, CSS strings and DOM order are not behavior. Assert role, accessible name and state instead.

## Coverage

80% is a floor, never lowered, and coverage is expected to settle near it. Never delete a test that catches a real regression to move the number. If pruning takes a package below 80%, add behavior tests at the module's seam (see `tdd`); exclude a file from coverage only if it has no behavior, in both its `vitest.config` and `matrix.coverage` in `.github/workflows/build.yml`. Each PR's Evidence shows the package's coverage before and after.

## Relation to AGENTS.md

AGENTS.md says never to fix a failing test by skipping, deleting or weakening it. Pruning doesn't conflict: it deletes passing tests that guard nothing. It never deletes a failing test and never lowers a threshold.

## What done looks like

- Every test left is anchored to intended behavior.
- Each one would fail on a regression, and only on a regression.
- No test asserts code that no longer exists.
- No two tests guard the same behavior.
- No production code exists only for tests.

## Example

```diff
--- a/pricing.test.ts
+++ b/pricing.test.ts
@@ rewritten: the expected value repeated the code's logic @@
 test("applies the discount", () => {
-  const price = 100;
-  expect(applyDiscount(price, 0.2)).toBe(price - price * 0.2);
+  expect(applyDiscount(100, 0.2)).toBe(80);
 });

--- a/cart.test.ts
+++ b/cart.test.ts
@@ rewritten against what callers see: it asserted private state @@
 test("adds an item to the cart", () => {
   const cart = new Cart();
   cart.add(book);
-  expect(cart._items.length).toBe(1);
+  expect(cart.total()).toBe(book.price);
 });

@@ deleted: checkout.test.ts already guards the same total @@
-test("total includes tax", () => {
-  expect(cartTotal([book], { tax: 0.1 })).toBe(11);
-});

--- a/export.test.ts
+++ b/export.test.ts
@@ deleted: it guards code that no longer exists @@
-test("legacy exporter is gone", () => {
-  expect(existsSync("src/export/legacy.ts")).toBe(false);
-});

--- a/session.test.ts
+++ b/session.test.ts
@@ deleted, with the production code that only existed for it @@
-test("clears the cache", () => {
-  _resetCacheForTests();
-  expect(_getCacheSize()).toBe(0);
-});

--- a/session.ts
+++ b/session.ts
@@ @@
-export function _resetCacheForTests() { cache.clear(); }
-export function _getCacheSize() { return cache.size; }
```
