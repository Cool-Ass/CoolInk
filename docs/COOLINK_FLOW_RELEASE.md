# CoolInk Flow — pełne wdrożenie INKFLOW

Release scope: translate the actual interactive INKFLOW prototype into the existing production system, not a cosmetic reskin. Preserve all existing data, permissions, API, multi-session logic, availability and buffer validation, Google/ICS sync, private media, signed document snapshots, BLIK, loyalty/vouchers, waitlist, CMS, roles, privacy, backups, audit and inventory. No simulated data, no production test writes. Brand: black, charcoal, gold and original CoolInk identity.

## Release gate (all items required)
- [ ] Admin Today: real action inbox, daily schedule, upcoming appointments, direct actions; preserve configurable sections.
- [ ] Admin calendar: week/month and practical day/agenda flow; create, confirm, reschedule, cancel, no-show, complete and settle from the same real appointment context; free slots, collisions, promotions, Google and ICS continue working.
- [ ] Admin submissions: standalone inbox of real inquiries, requests and proposals with clear next action, client contact, quote and appointment proposals, existing APIs and status transitions.
- [ ] Admin projects: status-grouped board with search/history, complete multi-session project workspace and direct next-session, messages, inspirations, estimate and settlement actions. Read-only board navigation is not enough.
- [ ] CRM: client card, project/visit history, notes, contact, documents, payment and loyalty, preserve privacy requests and permissions.
- [ ] Messages: consistent inbox/project conversation, unread counters, attachments, delivery/read state.
- [ ] Finances: pending settlements and real payment history, deposit/discount/voucher/loyalty handled once, existing reports and period filters.
- [ ] Team, marketing, loyalty/vouchers, portfolio/services/flash, documents, reports, settings: cohesive workflow and navigation, retain role restrictions and every real feature.
- [ ] Client start: one clear next action, upcoming appointment(s), outstanding tasks, easy new tattoo CTA.
- [ ] Client new tattoo: actual booking wizard with available slots only; consultation, new project, existing project/next session, flash, voucher, waitlist, consents, confirmation and error/recovery.
- [ ] Client projects: clear stages and multi-session progress, estimate, inspirations, discussion, session details and history; no lost actions.
- [ ] Client visits: separate actual upcoming/history list and calendar links, cancellation/reschedule/confirmation as permitted.
- [ ] Client payments: visit-specific deposits and receipts, accurate archived history, no false payment state.
- [ ] Client documents: outstanding checklist, signature per session, archive PDF, policy information.
- [ ] Client aftercare: visit-specific instructions, photos, contact.
- [ ] Client benefits: loyalty and vouchers; portfolio/inspirations and profile/settings/push/PWA.
- [ ] Shared visual system: consistent navigation, mobile touch targets, accessibility, focus and dialogs, black/gold Flow identity; preserve CMS and original logo. Dedicated icon only if source assets are suitable.
- [ ] Regression inventory: all pre-existing modules and permissions accounted for. Add tests for changed behavior (including cross-client isolation and new pages); run complete lint, typecheck, unit, desktop/mobile E2E, security/DB/backup checks and both Vercel previews for the exact latest SHA.
- [ ] No merge until all release scope is verified, no unresolved blocking errors, main base compatible. After merge, check exact merge SHA, actual Vercel production deployment and domain coolinktattoo.studio; smoke-check read-only routes. Report only completed verified production or a blocker requiring owner input.

## Current implementation state
PR #71 was merged as the initial groundwork. On ux/flow-complete: first real project board, client visits/payments/benefits pages, shared navigation, project direct-link and board styles, plus new regression assertions. These are work in progress, not the complete release. The checklist is deliberately unchecked until each item has been reviewed and verified. Do not equate adding a link or a static UI with completing an operational workflow. Update this document with concrete file/commit/test evidence as work proceeds.

## 2026-12-12 — browser regression repair
- Run [308](https://github.com/Cool-Ass/CoolInk/actions/runs/48960047402) on `1bf336de5731f26290dd3eca7cd747223e1def17`: lint, typecheck, unit, build, isolated DB authorization, backup, CodeQL and both previews passed; browser suite stopped at first test because the viewport assertion compared a Promise to true (29 tests did not run).
- `bfe99d16e135d388d282220e51256cd60e8fae1c`: corrected `e2e/account.spec.cjs` to poll the actual resolved viewport width condition, retaining the original overflow threshold and assertion. Full CI on the new head remains required; no release gates marked complete.

## 2026-12-13 — actual workflow implementation
- Previous head b6f4d5f: both previews and Quality and security run 48965477560 passed. The full release was not merged.
- 46fcb477, 1f351305: real daily agenda in admin calendar (Warsaw day, chronological actual visits, resolved availability, blocks, promotions and read-only Google events); opens the existing editor including documents, settlement and conversation, and existing new appointment and availability forms.
- 2a7fd7e8: existing desktop/mobile browser scenario now exercises the daily agenda and verifies no accidental appointment mutation.
- 1d5e954b, 33dcd5a9, 1dddebf2, 8ec26b5f, a9bfc7d5: project workspace shows sessions and direct actions for conversation, history/settlement and new session prefilled to the actual existing project and client, respecting archive and terminal states. Existing mutation APIs remain authoritative.
- da027955: browser assertions for project-specific next-session flow, existing appointment count and actual selected client/project.
- New head must pass CI; these changes are not yet verified or production deployed. Next implementation priority: separate submissions workflow with real action-specific CTA and project messages/deposit/confirmation context; then client journey and remaining module-by-module workflow audit. Keep full release checklist open until demonstrated.

## 2026-12-13 — submissions actions
- c6daf023: explicit form labels repaired browser regression; Quality and security run 49048005121 succeeded.
- 86fcd38d, 62af197a, 0cbaeaa3: submission cards expose every pending appointment, direct project chat and existing proposal form; proposal conversion now uses Warsaw timezone and elapsed duration. Existing APIs remain authoritative. Deposit handling is not yet rebuilt.
- 0ab53d49: browser assertions for pending request ordering, selected chat and direct proposal form. New head CI required; no release gates closed.

## 2026-12-13 — submission deposit entry point
- c1656427: both Vercel previews and Quality and security run 49053396088 passed.
- faf3a2c0, 1befd6f4, f0eb16ed, 31cb0458: finance-authorized submission cards show individual awaiting deposits and open the existing appointment settlement workspace directly. No payment mutation or new API; existing legacy assignment and finance authorization remain authoritative.
- 7a5093e8: isolated browser fixture verifies exact appointment link, selected settlement tab and unchanged payment status after opening. New CI pending; no checklist gates closed. Next: review legacy deposit visibility and client journey.

## 2026-12-13 — client payment history
- f5989b8f: Quality and security run 49068812349 and both Vercel previews succeeded.
- 67bf8219: client payments now lists persisted paid session deposits separately from settlements, explicitly warns against double counting, and links archived sessions correctly in both histories. Client ownership filter retained; no mutation or inferred payment state. Unassigned legacy project deposits still require review.
- 24a748b8: isolated browser assertions for paid versus awaiting amounts and archive navigation; new CI required. No release gates closed.

## 2026-12-13 — pending next-session visibility
- 589770b9 and 33a3bac3: legacy deposit display and regression tests; both Vercel previews for 33a3bac3 succeeded. Full CI not independently confirmed in this run.
- c9db2605: submissions include pending requested/proposed appointments of nonterminal, nonarchived projects even when the project is already in progress or awaiting another session. Existing stage labels and mutation APIs retained.
- 129fe732: browser regression verifies two pending requests remain visible under W realizacji and opening the inbox does not change project status. Full CI required; no release gates closed.

## 2026-12-13 — client start upcoming sessions
- 9f3a89e6: Quality and security completed successfully.
- 84982e35: client start lists all active upcoming sessions chronologically, with individual project/session links and actual status. Reuses existing ownership, archive, expiry and date predicates; no mutation or new API.
- eb3a9dc7: browser fixture checks both upcoming session links, order and confirmed status. Full CI on new head required; no release gates closed.

## 2026-12-13 — archived visit history
- 80c37f72: Quality and security run 49106182109 completed successfully.
- d73b073c: client visits retain terminal sessions from archived owned projects, mark them as archived and link to archive project details. Archived active sessions remain hidden; no new mutation or aftercare action for archived sessions.
- b108e96a: isolated browser regression covers completed archived session visibility, exact archive link and exclusion of active archived session; fixture restored. New CI and previews required; no release gates closed.
## 2026-12-14 — connected client and studio workflows
- Booking completion now opens the exact persisted project/session; dismissing an unfinished booking keeps the availability calendar. Existing-project continuation preselects an owned eligible tattoo. Invalid reschedule entry points no longer silently become new bookings.
- Client project workspace exposes project conversation, next session and completed-session progress; server refresh updates an open session after a proposal response. Cancellation failures are visible and archived projects do not offer active visit mutations.
- Aftercare opens the actual project conversation and has an honest empty state. Client conversation selection is ownership-filtered server-side.
- Studio queue opens the exact project, messages open the selected project chat, and finance links open the relevant session settlement. CRM project details read refreshed project data.
- Local checks: lint passed (21 existing warnings), typecheck, 122 unit files / 713 tests, production build and production dependency audit (0 vulnerabilities). Browser regression expanded for continuation, dismissal, invalid reschedule and persisted booking navigation. Exact-head CI and preview validation pending; release gates remain open.
