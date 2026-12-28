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

Set or change the optional Lichess token (the parameter holds `none` until then). Create it on lichess.org with only
the `study:read` scope, because Lichess refuses to show a broadcast to a token without it:

```sh
aws ssm put-parameter --name /resultify-aws/lichess-token --type SecureString --overwrite --value <token>
```

When Lichess refuses the token, the planner reads the page without it and logs `trying without it`. Runs keep working,
but at the lower rate limit, so replace the token.

## Failures and alarms

All alarms email the address in `terraform.tfvars` through one SNS topic.

| Alarm | Means |
|---|---|
| `resultify-aws-games-dlq` | A game failed twice and is in the dead-letter queue. |
| `resultify-aws-games-waiting` | A game has waited over an hour, so the analyser is stuck, slow or cannot start. |
| `resultify-aws-analyser-errors` | The analyser failed. |
| `resultify-aws-planner-errors` | No planner run has worked for three hours, or the planner has stopped running. One failed run only means Lichess did not answer. |
| `resultify-aws-publisher-errors` | The publisher failed. |

The engine results are stored after every position, and the engine stops 90 seconds before the Lambda's 15 minutes are
over. A game that needs more time is marked `failed` with `ran out of time`, and its next try goes on from the last
position.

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
`DATA_BUCKET` and `SITE_BUCKET`, all from the Terraform outputs. Every write to the site bucket carries the cache
rule of its key (`siteCacheControl` in `pipeline/src/publish/site-keys.ts`). The publisher never clears CloudFront's
copies of game files, so after rewriting them run:

```sh
aws cloudfront create-invalidation --distribution-id <distribution_id> --paths "/content/games/*"
```

To rewrite every game and event page on the current site build, as the deploy workflow does:

```sh
aws lambda invoke --function-name resultify-aws-publisher --cli-binary-format raw-in-base64-out --payload '{"republishAll":true}' republish.json
```

## Security and caching checks

The response headers, the bucket policies and the roles are all in Terraform, so `terraform plan` showing no changes
means the live setup matches the code. These commands check the result from the outside.

The security headers and cache rules of the site, where every page should show `Content-Security-Policy`,
`X-Frame-Options: DENY` and `Strict-Transport-Security`, and a second request should be a `Hit`:

```sh
curl -sI https://<site_domain>/ | grep -iE "content-security|x-frame|strict-transport|cache-control|x-cache"
curl -sI https://<site_domain>/content/index.json | grep -iE "cache-control|x-cache"
```

The buckets refuse plain HTTP, even for an administrator, and give nothing to a direct public request:

```sh
aws s3api list-objects-v2 --bucket <site_bucket> --max-items 1 --endpoint-url http://s3.<region>.amazonaws.com
curl -s -o /dev/null -w "%{http_code}\n" https://<site_bucket>.s3.<region>.amazonaws.com/index.html
```

The first answers Access Denied with an explicit deny in a resource-based policy, and the second answers 403.

The policy simulator cannot read the Organization's service control policies from a member account, so
`simulate-principal-policy` denies everything there. Test a role's own policy document instead, such as the analyser
writing a game row (allowed) and the run state row (denied):

```sh
POLICY=$(aws iam get-role-policy --role-name resultify-aws-analyser --policy-name analyser --query PolicyDocument --output json | jq -c .)
aws iam simulate-custom-policy --policy-input-list "$POLICY" --action-names dynamodb:PutItem \
  --resource-arns <games_table_arn> \
  --context-entries "ContextKeyName=dynamodb:LeadingKeys,ContextKeyValues=RUN#state,ContextKeyType=stringList"
```

A new outside source for the site, such as a font host or an analytics script, is blocked by the content security
policy until it is added to `aws_cloudfront_response_headers_policy.security` in `infra/cloudfront.tf`. A blocked
source shows as an error in the browser console.

Site files written before cache rules existed have none. To give the game files theirs without changing their
content, copy them onto themselves with new metadata, then clear CloudFront's copies:

```sh
aws s3 cp s3://<site_bucket>/content/games/ s3://<site_bucket>/content/games/ --recursive --metadata-directive REPLACE \
  --content-type "application/json; charset=utf-8" --cache-control "public, max-age=300, s-maxage=86400"
aws cloudfront create-invalidation --distribution-id <distribution_id> --paths "/content/games/*"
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
