# Acceptance review

Use synthetic requests from [the sample set](../server/src/samples.js). Record the commit, browser and result for each case in a release issue. These are expected results.

| ID | Action | Expected result |
| --- | --- | --- |
| M1 | Submit the clothing store example at /try | An analysis opens without sign-in. Blank input cannot be submitted. |
| M2 | Open Brief and edit the summary | The latest text is visible and editable. |
| M3 | Compare the three categories | Login and product viewing have evidence. “Modern” and “quickly” need clarification. No invented deadline appears. |
| M4 | Select View original | The original wording is available for comparison. |
| M5 | Toggle a deliverable | The checked item changes state and the proposed completion condition stays visible. |
| M6 | Review questions | Ask about content, schedule, checkout and ownership. Check a non-shop request separately. |
| M7 | Copy brief into a text editor | Find the edited summary, original message, evidence, checklist state and questions. |
| R1 | Use two different customers | One customer cannot open the other customer's project. |
| R2 | Try to generate an SRS before sign-off | Unresolved important requirements or missing sign-off block generation. |
| R3 | Resolve outstanding decisions and have the customer confirm | The developer can generate an SRS. Review the exported files and UML manually. |
| R4 | Add a requirement after approval | The previous SRS shows outdated and generation requires renewed approval. |
| R5 | Reload /try and /developer-login on Vercel | Both pages load. Confirm Render reports database.connected as true. |

For each failure, record the smallest input, expected result, actual result and issue link. Avoid screenshots with credentials or personal data.
