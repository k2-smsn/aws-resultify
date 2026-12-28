# LAMBDA FUNCTIONS
# The code comes from `npm run build:lambdas`, which bundles each handler into `pipeline/dist/{name}`. Terraform zips
# each folder, so an apply after a build ships the new code. The analyser zip holds the Stockfish binary, which makes
# it larger than a direct upload allows, so it goes through the data bucket.
locals {
  dist             = "${path.module}/../pipeline/dist"
  build            = "${path.module}/.build"
  analyser_timeout = 900

  # The writer's model, as `config.writer.modelId` in `pipeline/src/config.ts` names it. The Australian inference
  # profile sends each call to a foundation model in one of the Australian regions.
  writer_profile_id = "au.anthropic.claude-haiku-4-5-20251001-v1:0"
  writer_model_id   = trimprefix(local.writer_profile_id, "au.")
}

data "archive_file" "planner" {
  type        = "zip"
  source_dir  = "${local.dist}/planner"
  output_path = "${local.build}/planner.zip"
}

data "archive_file" "analyser" {
  type        = "zip"
  source_dir  = "${local.dist}/analyser"
  output_path = "${local.build}/analyser.zip"
}

data "archive_file" "publisher" {
  type        = "zip"
  source_dir  = "${local.dist}/publisher"
  output_path = "${local.build}/publisher.zip"
}

resource "aws_s3_object" "analyser_code" {
  bucket      = aws_s3_bucket.data.id
  key         = "lambda/analyser.zip"
  source      = data.archive_file.analyser.output_path
  source_hash = data.archive_file.analyser.output_base64sha256

  # The analyser cannot work without its engine, so a zip without the whole Stockfish bundle is never uploaded.
  lifecycle {
    precondition {
      condition = alltrue([
        for name in ["stockfish", "ld-linux-x86-64.so.2", "libc.so.6", "libm.so.6"] :
        fileexists("${local.dist}/analyser/stockfish/${name}")
      ])
      error_message = "pipeline/dist/analyser/stockfish is incomplete. Run npm run build:lambdas with STOCKFISH_LINUX_DIR set."
    }
  }
}

# LOG GROUPS
# Made before the functions, so Lambda never creates them with no expiry.
resource "aws_cloudwatch_log_group" "planner" {
  name              = "/aws/lambda/${local.name}-planner"
  retention_in_days = 30
}

resource "aws_cloudwatch_log_group" "analyser" {
  name              = "/aws/lambda/${local.name}-analyser"
  retention_in_days = 30
}

resource "aws_cloudwatch_log_group" "publisher" {
  name              = "/aws/lambda/${local.name}-publisher"
  retention_in_days = 30
}

# PLANNER
# Every hour it finds the newly finished elite games and queues the top ones.
resource "aws_lambda_function" "planner" {
  function_name    = "${local.name}-planner"
  role             = aws_iam_role.planner.arn
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.planner.output_path
  source_code_hash = data.archive_file.planner.output_base64sha256
  memory_size      = 512
  timeout          = 300

  environment {
    variables = {
      GAMES_TABLE             = aws_dynamodb_table.games.name
      GAMES_QUEUE_URL         = aws_sqs_queue.games.url
      LICHESS_TOKEN_PARAMETER = aws_ssm_parameter.lichess_token.name
    }
  }

  depends_on = [aws_cloudwatch_log_group.planner]
}

# ANALYSER
# One game per call: engine, facts and text. Stockfish searches on one thread, and the memory sets how much CPU it gets.
resource "aws_lambda_function" "analyser" {
  function_name    = "${local.name}-analyser"
  role             = aws_iam_role.analyser.arn
  runtime          = "nodejs24.x"
  architectures    = [var.analyser_architecture]
  handler          = "index.handler"
  s3_bucket        = aws_s3_object.analyser_code.bucket
  s3_key           = aws_s3_object.analyser_code.key
  source_code_hash = data.archive_file.analyser.output_base64sha256
  memory_size      = var.analyser_memory_mb
  timeout          = local.analyser_timeout

  environment {
    variables = {
      GAMES_TABLE = aws_dynamodb_table.games.name
      DATA_BUCKET = aws_s3_bucket.data.bucket
      SITE_BUCKET = aws_s3_bucket.site.bucket
    }
  }

  depends_on = [aws_cloudwatch_log_group.analyser]
}

# Two games at most run at once. The limit sits on the queue trigger, because the account's concurrency is too
# small to reserve any for one function.
resource "aws_lambda_event_source_mapping" "games_queue" {
  function_name    = aws_lambda_function.analyser.arn
  event_source_arn = aws_sqs_queue.games.arn
  batch_size       = 1

  scaling_config {
    maximum_concurrency = 2
  }
}

# PUBLISHER
# Runs when games become done, and once a day to drop old days from Home.
resource "aws_lambda_function" "publisher" {
  function_name    = "${local.name}-publisher"
  role             = aws_iam_role.publisher.arn
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.publisher.output_path
  source_code_hash = data.archive_file.publisher.output_base64sha256
  memory_size      = 512
  timeout          = 120

  environment {
    variables = {
      GAMES_TABLE     = aws_dynamodb_table.games.name
      SITE_BUCKET     = aws_s3_bucket.site.bucket
      DISTRIBUTION_ID = aws_cloudfront_distribution.site.id
      SITE_URL        = "https://${aws_cloudfront_distribution.site.domain_name}"
    }
  }

  depends_on = [aws_cloudwatch_log_group.publisher]
}

# Only rows that became done reach the publisher. The stream hands each shard to one call at a time, so publishes do
# not race, and a short batching window lets the games of one round share a publish.
resource "aws_lambda_event_source_mapping" "games_stream" {
  function_name                      = aws_lambda_function.publisher.arn
  event_source_arn                   = aws_dynamodb_table.games.stream_arn
  starting_position                  = "LATEST"
  batch_size                         = 20
  maximum_batching_window_in_seconds = 30
  maximum_retry_attempts             = 3
  maximum_record_age_in_seconds      = 3600
  parallelization_factor             = 1

  filter_criteria {
    filter {
      pattern = jsonencode({ dynamodb = { NewImage = { status = { S = ["done"] } } } })
    }
  }
}
