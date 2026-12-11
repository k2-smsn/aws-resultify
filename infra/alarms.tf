# ALERTS
# Alarms email the alert address through one SNS topic. The subscription must be confirmed from the email that SNS
# sends after the apply, or no alarm is delivered. Missing data counts as fine, because a quiet hour has no errors.
resource "aws_sns_topic" "alerts" {
  name = "${local.name}-alerts"
}

resource "aws_sns_topic_subscription" "alerts_email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# A game failed twice and waits in the dead-letter queue.
resource "aws_cloudwatch_metric_alarm" "games_dlq" {
  alarm_name          = "${local.name}-games-dlq"
  alarm_description   = "A game failed twice and is in the dead-letter queue. Its row in the games table holds the error."
  namespace           = "AWS/SQS"
  metric_name         = "ApproximateNumberOfMessagesVisible"
  dimensions          = { QueueName = aws_sqs_queue.games_dlq.name }
  statistic           = "Maximum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

# The analyser failed on a game. SQS tries it once more, so this can come before a success.
resource "aws_cloudwatch_metric_alarm" "analyser_errors" {
  alarm_name          = "${local.name}-analyser-errors"
  alarm_description   = "The analyser failed on a game. See the log group /aws/lambda/${local.name}-analyser."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.analyser.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

# A game has waited over an hour for the analyser, so the analyser is stuck or cannot start.
resource "aws_cloudwatch_metric_alarm" "games_waiting" {
  alarm_name          = "${local.name}-games-waiting"
  alarm_description   = "A game has waited in the games queue for over an hour."
  namespace           = "AWS/SQS"
  metric_name         = "ApproximateAgeOfOldestMessage"
  dimensions          = { QueueName = aws_sqs_queue.games.name }
  statistic           = "Maximum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 3600
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

# One failed planner run only means Lichess did not answer, and the next run reads the same window. Three failed
# hours in a row need a look.
resource "aws_cloudwatch_metric_alarm" "planner_errors" {
  alarm_name          = "${local.name}-planner-errors"
  alarm_description   = "The planner failed three hours in a row. See the log group /aws/lambda/${local.name}-planner."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.planner.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 3
  datapoints_to_alarm = 3
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

# The publisher kept failing after the stream's retries, so new games are not listed.
resource "aws_cloudwatch_metric_alarm" "publisher_errors" {
  alarm_name          = "${local.name}-publisher-errors"
  alarm_description   = "The publisher failed. See the log group /aws/lambda/${local.name}-publisher."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.publisher.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
