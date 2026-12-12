# Resultify AWS

The elite international chess games of the day, each one read in under 2 minutes.

Every hour a pipeline finds the games that just finished at a short list of top events, runs Stockfish over every
position, turns the evaluations into facts (turning points, blunders, only moves, sacrifices, time trouble), and has
Claude on Amazon Bedrock write a short verdict and one paragraph per key moment. A validator checks that every move
the text names is real. The result is a static site: no login, no tracking, no API.

## How it works

```
EventBridge Scheduler (hourly)
  -> planner Lambda    Lichess broadcasts -> allowed events -> new finished games -> rank -> top 10
  -> SQS games queue   (dead-letter queue after 2 tries)
  -> analyser Lambda   PGN -> Stockfish evals -> facts -> Bedrock text -> validator -> game JSON, table row "done"
  -> DynamoDB stream
  -> publisher Lambda  Home index, event listings, game and event pages with their own share tags
  -> S3 site bucket <- CloudFront <- browser
```

In plain words, the pipeline works like a small newsroom that prints finished pages:

1. **The planner finds new games.** Every hour EventBridge Scheduler starts the planner. It asks Lichess which rounds
   of the allowed events finished since the last run, keeps the games with a 2500 average rating or more, records
   each new one in the DynamoDB table as `queued` and puts it on the SQS queue.
2. **The analyser writes the article.** It takes one game off the queue, runs Stockfish over every position, turns
   the evaluations into facts and a rating from Skip to Must read, and has Claude on Bedrock write the text, which
   the validator checks. It saves the game file to the site bucket and marks the row `done`. A game that fails twice
   goes to the dead-letter queue and raises an email alert.
3. **The publisher prints it.** The table stream starts the publisher when a row becomes `done`. It rebuilds the
   Home index and the event listing as JSON from the table, writes the game and event pages from the site template,
   rebuilds the RSS feed `/feed.xml` of the 30 newest games, and clears CloudFront's copies of what changed. It also
   runs once a day so old days drop off Home.
4. **The reader gets static files.** CloudFront serves everything from the site bucket. The React app runs in the
   browser and reads the JSON files. No Lambda runs and no database is read when someone visits: a small CloudFront
   Function only turns `/game/{id}` into `game/{id}.html`.

Where things live:

| Store | What it holds |
|---|---|
| DynamoDB table | Every game and its state (`queued`, `done` or `failed`), and the last planner run. The source of truth. |
| S3 data bucket | Engine evaluations and facts, so nothing is computed twice, and the Lambda code. |
| S3 site bucket | The built site, the JSON listings and game files, and the game and event pages. What readers get. |

Listings are rebuilt from the table on every publish, so a missed publish heals on the next one. Readers only ever
touch cached files, so traffic costs almost nothing and pages stay fast.

Two things change the site, and both deploy on their own:

- **New games:** the pipeline above, every hour, with nobody involved.
- **New site code** (how the site looks): a push to `main` runs the GitHub workflow, which builds the React app,
  uploads it and has the publisher rewrite every game and event page on the new build. See [Site](#site).

| Folder | What it holds |
|---|---|
| `shared/` | The data contracts the pipeline and the site share (`Game`, `Section`, `EventSummary`, `Index`). |
| `pipeline/` | The pipeline in TypeScript: Lichess, elite filter, ranking, chess, engine, facts, writer, publisher, storage, Lambda handlers, and the local runner `cli.ts`. |
| `site/` | React, Vite and React Router. Home, Game and Event pages read `/content/*.json`. |
| `infra/` | Terraform for every AWS resource. |
| `tests/` | Vitest unit tests and fixtures. |

The allowed events are listed in `pipeline/src/elite/lists.ts`, and every tunable (engine depth, thresholds, model id,
games per run) is in `pipeline/src/config.ts`.

## Setup

Needs Node 24, Terraform 1.16 or newer, the AWS CLI 2, and Stockfish for local runs.

```sh
npm install
cp .env.example .env
```

In `.env`, set `STOCKFISH_PATH` to the local Stockfish binary. `AWS_PROFILE` and `AWS_REGION` are used by local
writer runs, which call Bedrock.

## Local runs

The local runner uses the same code as the Lambdas, with files under `local-content/` instead of S3 and DynamoDB.

```sh
npm run pipeline -- --dry                     # rank the elite games of the last 4 weeks and print every decision
npm run pipeline -- --evals <file.pgn>        # evaluate one game with Stockfish and print the swings
npm run pipeline -- --no-ai --round <roundId> # facts only, no Bedrock, nothing published
npm run pipeline -- --round <roundId>         # analyse, write, record and publish into local-content/site
npm run pipeline -- --pgn <file.pgn> --game 2 # the same for one game of a PGN file
npm run pipeline -- --write <id,id>           # write the text again from stored facts and evals
```

Then `npm run dev` serves the site with the published content at `http://localhost:5173`.

```sh
npm test            # unit tests
npm run typecheck   # every workspace
```

## Deploying

### Infrastructure

The Terraform state lives in an S3 bucket made by hand once (see `infra/versions.tf`). Copy
`infra/terraform.tfvars.example` to `infra/terraform.tfvars` and set the alert email.

```sh
cd infra
terraform init
terraform plan -out tf.plan
terraform apply tf.plan
```

After the first apply, confirm the two emails AWS sends: the budget notice and the SNS subscription of the alarms.

### Lambda code

```sh
npm run build:lambdas --workspace pipeline
```

This bundles each handler into `pipeline/dist/{name}`. The analyser also needs a Linux Stockfish bundle, a folder
with four files. Set `STOCKFISH_LINUX_DIR` to it (in the shell or `.env`), or fill `pipeline/vendor/stockfish-linux`.
The build stops with a message when a file is missing, and so does `terraform plan`.

1. `stockfish`: the official `stockfish-linux-x86-64-universal` binary from the Stockfish releases. It must match
   `analyser_architecture` (`x86_64` by default).
2. `ld-linux-x86-64.so.2`, `libc.so.6` and `libm.so.6`: from `lib/x86_64-linux-gnu` in Ubuntu 22.04's `libc6`
   package (glibc 2.35). The official binary needs glibc 2.35 and the Lambda runtime, Amazon Linux 2023, has 2.34,
   so the analyser starts Stockfish through this loader and these libraries instead of the system ones.

A `terraform apply` after a build ships the new code.

### Site

The workflow `.github/workflows/deploy-site.yml` builds the site and uploads it on every push to `main` that changes
`site/` or `shared/`, then runs the publisher with `{"republishAll": true}`. Each game and event page is a copy of
`index.html` with its own head, so a page written before a deploy would keep loading the old build until it is
written again. This rewrites them all and clears CloudFront's copies of `/game/*` and `/event/*`. The workflow signs
in through an OpenID Connect role:

1. Set `github_repository = "owner@ownerId/name@repoId"` in `infra/terraform.tfvars` and apply. This makes the role.
   GitHub names the repository with its numeric ids in the sign-in token, so a deleted and remade repository of the
   same name is not trusted. Both ids are in `https://api.github.com/repos/owner/name` (`owner.id` and `id`).
2. In the GitHub repository, add the variables `AWS_DEPLOY_ROLE_ARN` (output `site_deploy_role_arn`), `SITE_BUCKET`
   (output `site_bucket`) and `DISTRIBUTION_ID` (output `distribution_id`).

The same upload by hand:

```sh
npm run build --workspace site
aws s3 sync site/dist/assets s3://<site_bucket>/assets --cache-control "public, max-age=31536000, immutable" --profile resultify-aws
aws s3 cp site/dist/index.html s3://<site_bucket>/index.html --content-type "text/html; charset=utf-8" --cache-control "no-cache" --profile resultify-aws
aws cloudfront create-invalidation --distribution-id <distribution_id> --paths /index.html --profile resultify-aws
aws lambda invoke --function-name resultify-aws-publisher --cli-binary-format raw-in-base64-out --payload '{"republishAll":true}' republish.json --profile resultify-aws
```

Old files under `assets/` are never deleted, because a page opened before a deploy may still ask for them.
The site has no other files today. A file added to `site/public` would need its own upload and a matching
permission in `infra/github.tf`.

The publisher reads `index.html` from the bucket as the template of every game and event page, so the site must be
uploaded before the first game is published.

## Operating

Run the planner now instead of waiting for the hour:

```sh
aws lambda invoke --function-name resultify-aws-planner out.json --profile resultify-aws
```

Set or change the optional Lichess token (the parameter holds `none` until then):

```sh
aws ssm put-parameter --name /resultify-aws/lichess-token --type SecureString --overwrite --value <token> --profile resultify-aws
```

A game that fails twice lands in the dead-letter queue and its table row is marked `failed` with the error. The
alarm `resultify-aws-games-dlq` emails when that happens. The message holds the whole game, so after fixing the
cause, move it back to the games queue and the analyser tries again (the planner never queues a game twice):

```sh
aws sqs start-message-move-task --source-arn <games_dlq_arn> --profile resultify-aws
```

To check that alarm emails arrive:

```sh
aws cloudwatch set-alarm-state --alarm-name resultify-aws-games-dlq --state-value ALARM --state-reason test --profile resultify-aws
```

### Measuring a run

In CloudWatch Logs Insights, on the log group `/aws/lambda/resultify-aws-analyser`, the time and memory of each
game:

```
filter @type = "REPORT"
| stats count() as games, avg(@duration) / 1000 as avgSeconds, max(@duration) / 1000 as maxSeconds,
        sum(@billedDuration) / 1000 * 6 as gbSeconds, max(@maxMemoryUsed) / 1000000 as maxMemoryMb
```

`gbSeconds` assumes 6 GB of memory: use the `analyser_memory_mb` in use, such as 3 on an account capped at 3008 MB. The Bedrock tokens, which the writer logs once per call:

```
filter @message like /bedrockUsage/
| parse @message /"input":(?<inputTokens>\d+),"output":(?<outputTokens>\d+)/
| stats count() as calls, sum(inputTokens) as input, sum(outputTokens) as output
```

The drafts the validator sent back, with the rules they broke:

```
filter @message like /writerRetry/
| fields @timestamp, @message
| sort @timestamp desc
```

Multiply by the current Lambda and Bedrock prices for the region. An AWS Budget on the whole account emails at 80
percent of the monthly limit and when the forecast passes it.

## Manual steps

| Step | Where |
|---|---|
| Terraform state bucket, versioned, public access blocked | AWS CLI, once |
| Anthropic model access for the account | Bedrock console, once |
| Stockfish for Windows, path in `.env` | stockfishchess.org |
| Linux Stockfish for the analyser zip | stockfishchess.org |
| `terraform apply` | this machine |
| Confirm the budget and alarm emails | email inbox |
| GitHub repository, its variables and `github_repository` in tfvars | github.com |
| Lichess token, optional | lichess.org, then the SSM parameter |
