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
