# Operations

The commands below assume an AWS CLI profile for the account (add `--profile <name>` or set `AWS_PROFILE`).

## Running the pipeline

Run the planner now instead of waiting for the hour:

```sh
aws lambda invoke --function-name resultify-aws-planner out.json
```

Queue the newest elite games of the last few days that the table does not have yet:

```sh
GAMES_TABLE=<table> GAMES_QUEUE_URL=<url> npm run pipeline -- --backfill 5 --days 3
```

Set or change the optional Lichess token (the parameter holds `none` until then):

```sh
aws ssm put-parameter --name /resultify-aws/lichess-token --type SecureString --overwrite --value <token>
```

## Failures and alarms

All alarms email the address in `terraform.tfvars` through one SNS topic.

| Alarm | Means |
|---|---|
| `resultify-aws-games-dlq` | A game failed twice and is in the dead-letter queue. |
| `resultify-aws-games-waiting` | A game has waited over an hour, so the analyser is stuck or cannot start. |
| `resultify-aws-analyser-errors` | The analyser failed. |
| `resultify-aws-planner-errors` | The planner failed three hours in a row. One failed run only means Lichess did not answer. |
| `resultify-aws-publisher-errors` | The publisher failed. |

A game that fails twice is marked `failed` in the table with the error. The message holds the whole game, so after
fixing the cause, move it back to the games queue and the analyser tries again (the planner never queues a game
twice):

```sh
aws sqs start-message-move-task --source-arn <games_dlq_arn>
```

To check that alarm emails arrive:

```sh
aws cloudwatch set-alarm-state --alarm-name resultify-aws-games-dlq --state-value ALARM --state-reason test
```

## Maintenance commands

These rewrite published data after a change to the data contracts, so older games gain the new fields. Each takes
`local` or `aws`.

```sh
npm run pipeline -- --resummarize aws   # write each done game's summary again from its game file
npm run pipeline -- --add-moves aws     # add every move to game files that have none, from the stored facts
```

On AWS, `--resummarize` needs `GAMES_TABLE` and `SITE_BUCKET`, and `--add-moves` needs `GAMES_TABLE`,
`DATA_BUCKET` and `SITE_BUCKET`, all from the Terraform outputs. The publisher never clears CloudFront's copies of
game files, so after rewriting them run:

```sh
aws cloudfront create-invalidation --distribution-id <distribution_id> --paths "/content/games/*"
```

To rewrite every game and event page on the current site build, as the deploy workflow does:

```sh
aws lambda invoke --function-name resultify-aws-publisher --cli-binary-format raw-in-base64-out --payload '{"republishAll":true}' republish.json
```

## Measuring a run

In CloudWatch Logs Insights, on the log group `/aws/lambda/resultify-aws-analyser`, the time and memory of each
game:

```
filter @type = "REPORT"
| stats count() as games, avg(@duration) / 1000 as avgSeconds, max(@duration) / 1000 as maxSeconds,
        sum(@billedDuration) / 1000 * 6 as gbSeconds, max(@maxMemoryUsed) / 1000000 as maxMemoryMb
```

`gbSeconds` assumes 6 GB of memory: use the `analyser_memory_mb` in use, such as 3 on an account capped at 3008 MB.

The Bedrock tokens, which the writer logs once per call:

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
