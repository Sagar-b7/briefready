# Testing and evaluation

Run `npm test` for the local verifier. The eight synthetic requests cover a clothing shop, a short request, exclusions, missed sentences, a chat, inconsistent wording, prompt injection and a non-shop case. Inspect [test-verifier.js](../server/src/test-verifier.js) for the assertions. The deterministic tests cannot establish accuracy for an external model.

Run `npm test --prefix client` to check copied text and excluded questions. Run `npm run build` for a production bundle.

## API test

Use a disposable MySQL instance on localhost, an empty database named `briefready_test` and test-only developer credentials in the root .env. Leave port 3099 free. Run from the root after installing dependencies.

```sh
npm run db:init
npm run db:seed
npm run test:api
```

The test starts its own server. It registers two customers, exercises approval and permission checks, downloads three export formats and checks reapproval. Test data stays in the disposable database. CI provisions a temporary database for this purpose.

## Review report

Record revision, browser, engine mode and sample ID. Count unsupported confirmations and missed decisions separately. For exports, inspect long lines, tables, diagram labels and requirement IDs. Attach results to the release issue using [the acceptance checklist](ACCEPTANCE.md). Keep generated documents out of Git.
