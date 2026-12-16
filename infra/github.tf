# GITHUB DEPLOY ROLE
# The site workflow signs in to AWS with GitHub's OpenID Connect token, so no AWS key is stored in GitHub. The role
# trusts only pushes to the main branch of one repository, named by its ids as GitHub writes it in the token. It may
# only replace the built site files, clear CloudFront's copy and run the publisher, which rewrites every page on the
# new build. It is made once `github_repository` is set.
locals {
  github_enabled = var.github_repository != ""
}

resource "aws_iam_openid_connect_provider" "github" {
  count          = local.github_enabled ? 1 : 0
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

data "aws_iam_policy_document" "github_assume" {
  count = local.github_enabled ? 1 : 0

  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github[0].arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${var.github_repository}:ref:refs/heads/main"]
    }
  }
}

resource "aws_iam_role" "site_deploy" {
  count              = local.github_enabled ? 1 : 0
  name               = "${local.name}-site-deploy"
  assume_role_policy = data.aws_iam_policy_document.github_assume[0].json
}

# The built site is `index.html`, which is also the page template, `favicon.ico`, which browsers and feed readers ask
# for at the root, and the hashed files under `assets/`. Listings,
# game files and pages belong to the publisher, so the role cannot write them.
data "aws_iam_policy_document" "site_deploy" {
  statement {
    actions = ["s3:PutObject"]
    resources = [
      "${aws_s3_bucket.site.arn}/index.html",
      "${aws_s3_bucket.site.arn}/favicon.ico",
      "${aws_s3_bucket.site.arn}/assets/*",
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
  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.publisher.arn]
  }
}

resource "aws_iam_role_policy" "site_deploy" {
  count  = local.github_enabled ? 1 : 0
  name   = "site-deploy"
  role   = aws_iam_role.site_deploy[0].id
  policy = data.aws_iam_policy_document.site_deploy.json
}
