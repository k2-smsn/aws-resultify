# LAMBDA ROLES
# One role per function, each allowed only what its function does.
data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

data "aws_kms_alias" "ssm" {
  name = "alias/aws/ssm"
}

resource "aws_iam_role" "planner" {
  name               = "${local.name}-planner"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role" "analyser" {
  name               = "${local.name}-analyser"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role" "publisher" {
  name               = "${local.name}-publisher"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

# PLANNER
# Reads which games are stored, records the queued ones and the run time, sends to the queue and reads the token.
data "aws_iam_policy_document" "planner" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.planner.arn}:*"]
  }
  statement {
    actions   = ["dynamodb:BatchGetItem", "dynamodb:GetItem", "dynamodb:PutItem"]
    resources = [aws_dynamodb_table.games.arn]
  }
  statement {
    actions   = ["sqs:SendMessage"]
    resources = [aws_sqs_queue.games.arn]
  }
  statement {
    actions   = ["ssm:GetParameter"]
    resources = [aws_ssm_parameter.lichess_token.arn]
  }
  statement {
    actions   = ["kms:Decrypt"]
    resources = [data.aws_kms_alias.ssm.target_key_arn]
    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values   = ["ssm.${var.aws_region}.amazonaws.com"]
    }
  }
}

resource "aws_iam_role_policy" "planner" {
  name   = "planner"
  role   = aws_iam_role.planner.id
  policy = data.aws_iam_policy_document.planner.json
}

# ANALYSER
# Takes games from the queue, reads and writes the engine caches and facts, writes game files to the site, records
# the outcome in the table and calls the writer's model. Listing the data bucket lets a missing cache read as missing
# instead of as Access Denied. It may write only game rows, never the planner's run state, which DynamoDB checks
# against the partition key of each item.
data "aws_iam_policy_document" "analyser" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.analyser.arn}:*"]
  }
  statement {
    actions   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes", "sqs:ChangeMessageVisibility"]
    resources = [aws_sqs_queue.games.arn]
  }
  statement {
    actions   = ["s3:GetObject", "s3:PutObject"]
    resources = ["${aws_s3_bucket.data.arn}/evals/*", "${aws_s3_bucket.data.arn}/facts/*"]
  }
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.data.arn]
  }
  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.site.arn}/content/games/*"]
  }
  statement {
    actions   = ["dynamodb:PutItem"]
    resources = [aws_dynamodb_table.games.arn]
    condition {
      test     = "ForAllValues:StringLike"
      variable = "dynamodb:LeadingKeys"
      values   = ["GAME#*"]
    }
  }
  statement {
    actions = ["bedrock:InvokeModel"]
    resources = [
      "arn:aws:bedrock:${var.aws_region}:${local.account_id}:inference-profile/${local.writer_profile_id}",
      "arn:aws:bedrock:*::foundation-model/${local.writer_model_id}",
    ]
  }
}

resource "aws_iam_role_policy" "analyser" {
  name   = "analyser"
  role   = aws_iam_role.analyser.id
  policy = data.aws_iam_policy_document.analyser.json
}

# PUBLISHER
# Reads the table stream and the done games, reads the page template, writes listings and pages, and invalidates the
# changed listings and the RSS feed. After a site deploy it scans the done games index to rewrite every page.
data "aws_iam_policy_document" "publisher" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.publisher.arn}:*"]
  }
  statement {
    actions   = ["dynamodb:DescribeStream", "dynamodb:GetRecords", "dynamodb:GetShardIterator", "dynamodb:ListStreams"]
    resources = [aws_dynamodb_table.games.stream_arn]
  }
  statement {
    actions   = ["dynamodb:BatchGetItem", "dynamodb:Query"]
    resources = [aws_dynamodb_table.games.arn, "${aws_dynamodb_table.games.arn}/index/*"]
  }
  statement {
    actions   = ["dynamodb:Scan"]
    resources = ["${aws_dynamodb_table.games.arn}/index/byEvent"]
  }
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.site.arn}/index.html"]
  }
  statement {
    actions = ["s3:PutObject"]
    resources = [
      "${aws_s3_bucket.site.arn}/content/index.json",
      "${aws_s3_bucket.site.arn}/feed.xml",
      "${aws_s3_bucket.site.arn}/content/events/*",
      "${aws_s3_bucket.site.arn}/game/*",
      "${aws_s3_bucket.site.arn}/event/*",
    ]
  }
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.site.arn]
  }
  statement {
    actions   = ["cloudfront:CreateInvalidation"]
    resources = [aws_cloudfront_distribution.site.arn]
  }
}

resource "aws_iam_role_policy" "publisher" {
  name   = "publisher"
  role   = aws_iam_role.publisher.id
  policy = data.aws_iam_policy_document.publisher.json
}

# SCHEDULER
# EventBridge Scheduler may start the planner and the publisher, nothing else.
data "aws_iam_policy_document" "scheduler_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["scheduler.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [local.account_id]
    }
  }
}

resource "aws_iam_role" "scheduler" {
  name               = "${local.name}-scheduler"
  assume_role_policy = data.aws_iam_policy_document.scheduler_assume.json
}

data "aws_iam_policy_document" "scheduler" {
  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.planner.arn, aws_lambda_function.publisher.arn]
  }
}

resource "aws_iam_role_policy" "scheduler" {
  name   = "scheduler"
  role   = aws_iam_role.scheduler.id
  policy = data.aws_iam_policy_document.scheduler.json
}
