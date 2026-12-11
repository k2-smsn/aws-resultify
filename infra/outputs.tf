output "site_bucket" {
  description = "Bucket of the built site and the published pages."
  value       = aws_s3_bucket.site.bucket
}

output "data_bucket" {
  description = "Bucket of the engine caches and facts."
  value       = aws_s3_bucket.data.bucket
}

output "distribution_id" {
  description = "CloudFront distribution id, used for invalidations."
  value       = aws_cloudfront_distribution.site.id
}

output "site_url" {
  description = "Public address of the site."
  value       = "https://${aws_cloudfront_distribution.site.domain_name}"
}

output "games_table" {
  description = "DynamoDB table of games and run state."
  value       = aws_dynamodb_table.games.name
}

output "games_stream_arn" {
  description = "Stream of the games table, which feeds the publisher."
  value       = aws_dynamodb_table.games.stream_arn
}

output "planner_function" {
  description = "Planner function name, for a run by hand with aws lambda invoke."
  value       = aws_lambda_function.planner.function_name
}

output "games_queue_url" {
  description = "Queue of games waiting for the analyser."
  value       = aws_sqs_queue.games.url
}

output "games_dlq_url" {
  description = "Dead-letter queue of games that failed twice."
  value       = aws_sqs_queue.games_dlq.url
}

output "alerts_topic" {
  description = "SNS topic of the alarms, for a test message with aws sns publish."
  value       = aws_sns_topic.alerts.arn
}

output "site_deploy_role_arn" {
  description = "Role the site workflow assumes. Empty until github_repository is set."
  value       = local.github_enabled ? aws_iam_role.site_deploy[0].arn : ""
}

output "games_dlq_arn" {
  description = "Dead-letter queue ARN, the source of a message move back to the games queue."
  value       = aws_sqs_queue.games_dlq.arn
}
