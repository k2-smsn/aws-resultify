# SCHEDULES
# The planner runs every hour, so a game is published within about an hour of its end. The publisher runs once a
# day with no records, which rebuilds the Home index so days older than its window drop out on quiet days too.
resource "aws_scheduler_schedule" "planner" {
  name                = "${local.name}-planner-hourly"
  schedule_expression = "rate(1 hour)"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.planner.arn
    role_arn = aws_iam_role.scheduler.arn

    # A run that fails is not tried again, because the next hourly run reads the same window.
    retry_policy {
      maximum_retry_attempts = 0
    }
  }
}

resource "aws_scheduler_schedule" "publisher" {
  name                         = "${local.name}-publisher-daily"
  schedule_expression          = "cron(5 0 * * ? *)"
  schedule_expression_timezone = "UTC"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.publisher.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({})
  }
}
