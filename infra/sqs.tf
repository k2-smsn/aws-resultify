# GAMES QUEUE
# One message per game, from the planner to the analyser. A message stays hidden for twice the analyser's timeout
# while it runs. After two failed tries it moves to the dead-letter queue, where it waits for a person to look at it.
resource "aws_sqs_queue" "games_dlq" {
  name                      = "${local.name}-games-dlq"
  message_retention_seconds = 1209600
  sqs_managed_sse_enabled   = true
}

resource "aws_sqs_queue" "games" {
  name                       = "${local.name}-games"
  visibility_timeout_seconds = 2 * local.analyser_timeout
  # A game left unanalysed for a day is no longer news.
  message_retention_seconds = 86400
  sqs_managed_sse_enabled   = true

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.games_dlq.arn
    maxReceiveCount     = 2
  })
}
