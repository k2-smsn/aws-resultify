# Resultify AWS

[![ci](https://github.com/k2-smsn/aws-resultify/actions/workflows/ci.yml/badge.svg)](https://github.com/k2-smsn/aws-resultify/actions/workflows/ci.yml)
[![deploy-site](https://github.com/k2-smsn/aws-resultify/actions/workflows/deploy-site.yml/badge.svg)](https://github.com/k2-smsn/aws-resultify/actions/workflows/deploy-site.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Terraform](https://img.shields.io/badge/IaC-Terraform-7b42bc?logo=terraform&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-serverless-ff9900?logo=amazonwebservices&logoColor=white)

**The elite chess games of the day, each one explained in under 2 minutes.**

**Live site:** https://d15su9kuzay3jj.cloudfront.net · **RSS:** [`/feed.xml`](https://d15su9kuzay3jj.cloudfront.net/feed.xml)

Every hour a serverless pipeline on AWS finds the games that just finished at top international events, runs the
Stockfish chess engine over every position, turns the evaluations into facts (turning points, blunders, only moves,
time trouble), and has Claude on Amazon Bedrock write a short verdict and one paragraph per key moment. A validator
rejects any text that names a move the facts do not contain. The result is published as a static site: no login,
no tracking, and no server work when someone reads a page.

![Home page](docs/images/home.png)

<details>
<summary>Game page: the story on the left, a board that steps through every move on the right</summary>

![Game page](docs/images/game.png)

</details>

## Highlights

- **Event-driven serverless pipeline.** EventBridge Scheduler, Lambda, SQS with a dead-letter queue, DynamoDB
  Streams, S3 and CloudFront. A visit never starts a server, and Stockfish and Bedrock only run when a new game
  finishes.
- **All infrastructure in Terraform.** 49 resources in one stack, remote state in S3 with native locking,
  default tags on everything, and a provider guard that refuses to touch any other AWS account.
- **No long-lived keys in CI.** GitHub Actions signs in to AWS through OpenID Connect, with a role whose trust
  policy names the repository by its numeric ids and whose permissions only cover the site upload.
- **AI output you can trust.** The model only sees facts computed from the engine, and every move it names is
  checked against them. A draft that breaks a rule is sent back once with its problems listed.
- **A native binary on Lambda without containers.** The analyser ships Stockfish in a zip with its own glibc loader,
  because the official build needs a newer glibc than the Lambda runtime has.
- **Self-healing publishing.** Listings are rebuilt from the table on every publish, so a missed publish is fixed
  by the next one, and one publisher at a time means no two runs race.
- **Observability and cost control.** Error alarms on every function, alarms for the dead-letter queue and for
  games waiting too long, an account budget with forecast alerts, and Logs Insights queries for the time, memory
  and Bedrock tokens of each game.
- **Locked down by default.** A strict content security policy, private TLS-only buckets, one narrow role per
  function with row-level limits in DynamoDB, and outside data checked before it becomes a key, a path or a link.
- **Fast from the edge.** Every site file carries its own cache rule, pages stay at CloudFront until a publish or
  deploy clears them, and each page preloads its JSON while the app downloads.
- **235 unit tests** across the pipeline, the site logic and the CloudFront Function.

## Architecture

```mermaid
flowchart LR
  sched[EventBridge Scheduler<br/>hourly] --> planner[Planner Lambda]
  planner -- finished rounds --> lichess[(Lichess API)]
  planner -- "row: queued" --> table[(DynamoDB<br/>games table)]
  planner --> queue[[SQS games queue]]
  queue -- after 2 failures --> dlq[[Dead-letter queue]]
  queue --> analyser[Analyser Lambda<br/>Stockfish + facts]
  analyser --> bedrock[Amazon Bedrock<br/>Claude]
  analyser -- evals and facts --> data[(S3 data bucket)]
  analyser -- game JSON --> site[(S3 site bucket)]
  analyser -- "row: done" --> table
  table -- stream --> publisher[Publisher Lambda]
  publisher -- listings, pages, feed --> site
  publisher -- invalidate --> cdn[CloudFront]
  site --> cdn --> reader((Reader))
  gha[GitHub Actions<br/>OIDC] -- site build --> site
```

The pipeline works like a small newsroom that prints finished pages:

1. **The planner finds new games.** Every hour EventBridge Scheduler starts the planner. It asks Lichess which rounds
   of the allowed events finished since the last run, keeps the games with an average rating of 2500 or more, ranks
   them, records each new one in DynamoDB as `queued` and puts it on the SQS queue.
2. **The analyser writes the article.** It takes one game off the queue, runs Stockfish over every position, turns
   the evaluations into facts and a rating from Skip to Must read, and has Claude on Bedrock write the text, which
   the validator checks. It saves the game file to the site bucket and marks the row `done`. A game that fails twice
   goes to the dead-letter queue and raises an email alert.
3. **The publisher prints it.** The table stream starts the publisher when a row becomes `done`. It rebuilds the
   Home index and the event listings from the table, writes each game and event page from the site template with its
   own title and share tags, rebuilds the RSS feed, and clears CloudFront's copies of what changed. It also runs
   once a day so old days drop off Home.
4. **The reader gets static files.** CloudFront serves everything from the site bucket. The React app reads JSON
   files in the browser. A small CloudFront Function turns `/game/{id}` into `game/{id}.html`, and that is the only
   code that runs on a visit.

| Store | What it holds |
|---|---|
| DynamoDB table | Every game and its state (`queued`, `done` or `failed`), and the last planner run. The source of truth. |
| S3 data bucket | Engine evaluations and facts, so nothing is computed twice, and the Lambda code. |
| S3 site bucket | The built site, the JSON listings and game files, and the game and event pages. What readers get. |

Two things change the site, and both deploy on their own:

- **New games:** the pipeline above, every hour, with nobody involved.
- **New site code:** a push to `main` runs the GitHub workflow, which builds the React app, uploads it and has the
  publisher rewrite every page on the new build.

## Design decisions

| Decision | Why | Trade-off |
|---|---|---|
| Static site served from S3 and CloudFront | Readers only touch cached files, so traffic costs almost nothing and pages are fast | A page changes only when the publisher writes it again |
| Cache rules per file, cleared on change | Listings live a minute, game files five minutes in the browser, and pages stay at the edge until the publisher or a deploy clears them, so a visit rarely waits on the bucket | Every writer of the site bucket must clear what it rewrites |
| SQS between the planner and the analyser | Each game is retried on its own, failures land in a dead-letter queue, and concurrency is capped at the trigger | One more moving part than calling the analyser directly |
| DynamoDB Streams start the publisher | Publishing follows the data: a row that becomes `done` is enough, with no extra call | Stream records expire after 24 hours, so a long outage needs a manual republish |
| One publisher at a time, listings rebuilt from the table | No two publishes race, and any missed publish heals on the next | A full rebuild on every publish, cheap at this scale |
| Stockfish in a Lambda zip instead of Fargate | No container to build or run, pay per game, the same deploy path as the other functions | The zip has to carry a matching glibc loader and libraries |
| Evaluations and facts cached in S3 | Rewriting the text or changing the site never runs the engine again | Some storage for data readers never see |
| Text validated against the facts | Language models can invent moves, and a wrong move is the worst mistake a chess article can make | A rejected draft costs a second model call |
| An allow list of events and a rating floor | The site is news about the top games, so freshness matters more than coverage | New events are added by hand |
| OpenID Connect for GitHub Actions | No AWS key is stored anywhere, and the role only trusts this repository's `main` branch | One-time setup of the provider and the repository ids |
| A strict content security policy | Pages run only their own scripts and read only their own JSON, and no other site may frame them | Any new outside source, such as a font host, needs a change to the policy |
| Outside data checked where it enters | Lichess ids become S3 keys and paths, and Lichess links reach readers, so both are checked in the planner, again on the queue, and links once more in the site | A game with a malformed tag is skipped instead of published |

## Security

- No public endpoint besides the site: the buckets are private, only the CloudFront distribution may read the site
  bucket, both buckets refuse requests without TLS, and the Lambdas have no URLs.
- Every Lambda has its own role with only the actions and resources it uses. The analyser may write only game rows,
  checked by DynamoDB on the partition key (`dynamodb:LeadingKeys`), never the planner's run state.
- CloudFront sends a content security policy, `X-Frame-Options: DENY`, HSTS, `nosniff`, a referrer policy and a
  permissions policy, and strips the headers that name the origin.
- The site has no forms, accounts or cookies. The model's text is rendered as text, never as HTML, and page heads and
  the RSS feed escape every value.
- Lichess ids and links are checked in the planner, again when the analyser reads the queue, and links once more in
  the site, so a malformed broadcast tag can never become an S3 key, a path outside its folder or a `javascript:` link.
- GitHub Actions are pinned to commit ids, CI checks every push, and the deploy role signs in through OpenID Connect.

How to check each of these on the live site is in [operations](docs/OPERATIONS.md#security-and-caching-checks).

## Tech stack

| Area | Tools |
|---|---|
| Language | TypeScript (strict) across every workspace, npm workspaces |
| Pipeline | Node.js 24 on Lambda, esbuild bundles, chess.js, Stockfish over UCI, AWS SDK v3 |
| AI | Amazon Bedrock, Claude Haiku through the Australian cross-region inference profile, JSON response schema |
| Site | React, React Router, Vite, flat SVG chess pieces drawn for the site |
| Infrastructure | Terraform, Lambda, SQS, DynamoDB and Streams, S3, CloudFront and CloudFront Functions, EventBridge Scheduler, SSM Parameter Store, CloudWatch, SNS, AWS Budgets, IAM with OpenID Connect |
| Testing and CI | Vitest, GitHub Actions (checks on every push and pull request, deploys on `main`) |

## Repository layout

| Folder | What it holds |
|---|---|
| `shared/` | The data contracts the pipeline and the site share (`Game`, `Section`, `EventSummary`, `Index`), and the id and link checks both use. |
| `pipeline/` | The pipeline: Lichess, elite filter, ranking, chess, engine, facts, writer, publisher, storage, the Lambda handlers in `src/handlers/`, and the local runner `cli.ts`. |
| `site/` | The React app. Home, Game and Event pages read `/content/*.json`. |
| `infra/` | Terraform for every AWS resource, and the CloudFront Function. |
| `tests/` | Vitest unit tests and fixtures, laid out like the source. |
| `docs/` | [Deployment](docs/DEPLOYMENT.md), [operations](docs/OPERATIONS.md) and the screenshots. |

The allowed events are listed in `pipeline/src/elite/lists.ts`, and every tunable (engine depth, thresholds, model
id, games per run) is in `pipeline/src/config.ts`.

## Getting started

You need Node.js 24 and a local Stockfish binary. Writing the text also needs AWS credentials with Bedrock access.

```sh
npm install
cp .env.example .env    # set STOCKFISH_PATH, and AWS_PROFILE for Bedrock
```

The local runner uses the same code as the Lambdas, with files under `local-content/` instead of S3 and DynamoDB:

```sh
npm run pipeline -- --dry                     # rank the elite games of the last 4 weeks and print every decision
npm run pipeline -- --evals <file.pgn>        # evaluate one game with Stockfish and print the swings
npm run pipeline -- --no-ai --round <roundId> # facts only, no Bedrock, nothing published
npm run pipeline -- --round <roundId>         # analyse, write, record and publish into local-content/site
npm run pipeline -- --pgn <file.pgn> --game 2 # the same for one game of a PGN file
npm run pipeline -- --write <id,id>           # write the text again from stored facts and evaluations
```

Then `npm run dev` serves the site with the local content at `http://localhost:5173`.

## Testing

```sh
npm test            # unit tests (Vitest)
npm run typecheck   # tsc in every workspace
npx tsc --noEmit    # tsc over the tests
```

The [CI workflow](.github/workflows/ci.yml) runs all three, builds the site, and checks the Terraform format and
configuration on every push and pull request.

The tests cover PGN parsing, move replay, SAN and game endings; the engine output reader (against a fake UCI
engine); winning chances, fact building, moment tagging, opening detection, time controls, stage labels and the
score; the event allow list and ranking; the Lichess tour listing, the planner, backfill and their input checks; the
queue message checks; the DynamoDB and local tables; the publisher's listings, pages, preloads, cache rules and feed;
the writer's brief, move mentions and validator; the shared id and link checks; the site's board, formatting and view
logic; and the CloudFront path router.

## Deployment and operations

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): the Terraform stack, the Lambda bundles with Stockfish, and the site
  workflow with OpenID Connect.
- [docs/OPERATIONS.md](docs/OPERATIONS.md): running the planner by hand, the dead-letter queue, alarms, cost and
  performance queries, and maintenance commands.
