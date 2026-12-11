# Feature spec template

Copy this file to `docs/specs/NN-short-name.md` for each feature of the ground-zero redesign. Fill every section. If a section does not apply, write "Not applicable" and the reason instead of deleting it. The plan doc holds the decisions; a spec turns them into something a person or an AI assistant can build and check without asking.

Rules for the spec itself: English for the spec, Bahasa Indonesia in the kamu voice for every string a person reads, no em dash, no en dash and no double hyphen, and a source for every rule.

## 0. Header

| Field | Value |
| :- | :- |
| Spec | NN, short name |
| Tag | The gz tag this spec lands in, and its roadmap step |
| Plan sections | The plan sections it implements |
| Owner | Who answers questions about it |
| Status | Draft, Ready to build, Built or Verified |
| Checked against the code | Date and commit |

## 1. Job

One paragraph: who, in what situation, wants to get what done. Name the capability or assignment that gives access, not the job title, because a job title never grants approval (AGENTS.md).

## 2. What success looks like

The learning goal it serves (plan 16.3) and the evidence that will show it. No invented target: a number needs a baseline first.

## 3. Rules kept

Every business rule the feature touches, with its source: file and line, DEC number or V4 section. The UI never changes these. Changing one needs its own commit, a migration with a working down(), a test and a DEC entry (plan 12.6).

| Rule | Source |
| :- | :- |
| | |

## 4. Scope

- In: what this spec builds.
- Out: what it does not, and which spec or step covers it.

## 5. Screens and states

| Screen | Path | Template (plan 6.1) | The one primary action |
| :- | :- | :- | :- |
| | | | |

For every screen, cover the states of plan section 8: default, loading, empty, error, success, conflict (409), expired session (419), and offline where it applies. For each state write what the person sees, what is kept, and what they can do next. No state may end without a way forward.

## 6. Copy

Every string a person reads, in Bahasa Indonesia, kamu voice, sentence case, glossary words only, dates as "10 Des 2026" and times as "14.05 WIB".

| Key | Text | Where |
| :- | :- | :- |
| | | |

## 7. Data and server contract

Inertia props per page, the endpoints and their validation, and what the server computes. `my_turn` and the list of allowed actions always come from server policies; the browser never derives them.

## 8. Interaction

Focus order, keyboard use, what moves and how (plan section 8), and what is announced to screen readers.

## 9. Accessibility

The WCAG 2.2 AA criteria this feature is most likely to fail, and how each one is tested.

## 10. Performance

The route's budgets: LCP under 2.5 s, INP under 200 ms and CLS under 0.1 on a mid-range Android over 4G (plan 14.1), and JavaScript within the gz-shell build plus 10 percent. Name anything that loads only on this route.

## 11. Tests

| Layer | Test | Tool |
| :- | :- | :- |
| Rules | | PHPUnit 12 |
| Flow | | Playwright |
| Accessibility | | @axe-core/playwright, zero serious or critical findings |
| Look | | Playwright screenshots at 390 and 1440 px, light and dark |
| Copy | | The copy lint of plan section 9 |

## 12. Rollback

The tag before this spec, what reverts with it, and the down() of any migration.

## 13. Done when

The definition of done in plan 14.4, plus anything specific to this feature.

## 14. Open questions

| Question | Who answers | Blocks |
| :- | :- | :- |
| | | |
