# API contract

Use JSON and the `/api` prefix. Authenticated calls add `Authorization: Bearer <token>`. Failures generally contain `error` and may include `code`, `issues` or `blockers`. The [web client](../client/src/api.js) lists every request.

| Method and path | Caller | Request or result |
| --- | --- | --- |
| GET /health | Public | Check both `ok` and `database.connected`. The public draft can run when the latter is false. |
| GET /samples | Public | Example requests and worked replies |
| POST /analyse | Public | Send `text` and optional `projectType`. Receive `sourceText`, `items`, `questions`, `deliverables`, `developerQuestions` and `uml`. |
| POST /auth/register | Public | `full_name`, `email`, `password`, `confirm_password`, optional `phone`. Creates a customer. |
| POST /auth/login or /auth/developer-login | Public | `email` and `password` return `token` and `user` for the matching role. |
| POST /projects | Customer | `project_name`, `original_request`, optional `category` and `supporting_info`. Returns project ID. |
| GET /projects/:id | Owner or developer | Requirements, questions, latest brief, readiness, SRS versions and history |
| POST /projects/:id/confirm-all | Customer owner | Rejects unresolved important items with 409. |
| POST /projects/:id/srs/generate | Developer | Requires customer sign-off and at least one confirmed item. |
| GET /projects/:id/srs/:srsId/export?format=pdf | Owner or developer | Also supports docx and md. |

The draft uses `item.statement`, `item.status`, `item.quote` and `item.quoteVerified`. Persistent records use `requirement_description`, `classification`, `original_evidence` and `quote_verified`. Both have a requirement code. Classification can be confirmed, unclear, missing, excluded or not_applicable. Customer confirmation is a separate decision.

Common responses include 400 for invalid input, 401 for missing or expired authentication, 403 for role or ownership mismatch, 409 for an unresolved decision or duplicate email, 429 for rate limits and 503 for unavailable persistence.
