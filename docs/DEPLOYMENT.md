# Deployment

Everything in AWS is made by the Terraform stack in `infra/`. The Lambda code is bundled locally and shipped by
`terraform apply`. The site is built and uploaded by GitHub Actions on every push to `main`.

## Prerequisites

- Node.js 24, Terraform 1.16 or newer and the AWS CLI 2.
- An AWS account with Anthropic model access granted in the Bedrock console.
- An AWS CLI profile for that account. Nothing account-specific is committed: the account id, region and profile
  are Terraform variables, and the state bucket is given at init.

## Infrastructure

The Terraform state lives in a versioned S3 bucket with public access blocked, made by hand once. S3-native locking
(`use_lockfile`) means no DynamoDB lock table is needed.

Two files hold the settings of your account, and git ignores both:

- `infra/backend.hcl`, copied from `backend.hcl.example`: the state bucket, its region and the profile.
- `infra/terraform.tfvars`, copied from `terraform.tfvars.example`: the account id, the profile and the alert
  email. Terraform refuses to run against any account other than `account_id`.

```sh
cd infra
terraform init -backend-config=backend.hcl
terraform plan -out tf.plan
terraform apply tf.plan
```

After the first apply, confirm the two emails AWS sends: the budget notice and the SNS subscription of the alarms.

## Lambda code

```sh
npm run build:lambdas --workspace pipeline
```

This bundles each handler with esbuild into `pipeline/dist/{name}`. A `terraform apply` after a build ships the new
code.

The analyser also needs a Linux Stockfish bundle, a folder with four files. Set `STOCKFISH_LINUX_DIR` to it (in the
shell or `.env`), or fill `pipeline/vendor/stockfish-linux`. The build stops with a message when a file is missing,
and so does `terraform plan`.

1. `stockfish`: the official `stockfish-linux-x86-64-universal` binary from the Stockfish releases. It must match
   `analyser_architecture` (`x86_64` by default).
2. `ld-linux-x86-64.so.2`, `libc.so.6` and `libm.so.6`: from `lib/x86_64-linux-gnu` in Ubuntu 22.04's `libc6`
   package (glibc 2.35). The official binary needs glibc 2.35 and the Lambda runtime, Amazon Linux 2023, has 2.34,
   so the analyser starts Stockfish through this loader and these libraries instead of the system ones.

## Site

The workflow `.github/workflows/deploy-site.yml` runs on every push to `main` that changes `site/` or `shared/`.
It builds the site, uploads it, then runs the publisher with `{"republishAll": true}`. Each game and event page is a
copy of `index.html` with its own head, so a page written before a deploy would keep loading the old build until it
is written again. The republish rewrites them all and clears CloudFront's copies of `/game/*` and `/event/*`.

The workflow signs in to AWS through OpenID Connect, so no AWS key is stored in GitHub:

1. Set `github_repository = "owner@ownerId/name@repoId"` in `infra/terraform.tfvars` and apply. This makes the
   OIDC provider and the deploy role. GitHub names the repository with its numeric ids in the sign-in token, so a
   deleted and remade repository of the same name is not trusted. Both ids are in
   `https://api.github.com/repos/owner/name` (`owner.id` and `id`).
2. In the GitHub repository, add the variables `AWS_DEPLOY_ROLE_ARN` (output `site_deploy_role_arn`),
   `SITE_BUCKET` (output `site_bucket`) and `DISTRIBUTION_ID` (output `distribution_id`).

The same upload by hand:

```sh
npm run build --workspace site
aws s3 sync site/dist/assets s3://<site_bucket>/assets --cache-control "public, max-age=31536000, immutable"
aws s3 cp site/dist/index.html s3://<site_bucket>/index.html --content-type "text/html; charset=utf-8" --cache-control "public, max-age=0, must-revalidate, s-maxage=86400"
aws s3 cp site/dist/favicon.ico s3://<site_bucket>/favicon.ico --content-type "image/x-icon" --cache-control "public, max-age=86400"
aws cloudfront create-invalidation --distribution-id <distribution_id> --paths /index.html /favicon.ico
aws lambda invoke --function-name resultify-aws-publisher --cli-binary-format raw-in-base64-out --payload '{"republishAll":true}' republish.json
```

Old files under `assets/` are never deleted, because a page opened before a deploy may still ask for them. Besides
`index.html` and `assets/`, the site has one root file, `favicon.ico`, from `site/public`. Any other file added to
`site/public` would need its own upload and a matching permission in `infra/github.tf`. Other icons are imported
from `site/src/icons`, so they get hashed names under `assets/`.

The publisher reads `index.html` from the bucket as the template of every game and event page, so the site must be
uploaded before the first game is published.

## Manual steps

| Step | Where |
|---|---|
| Terraform state bucket, versioned, public access blocked | AWS CLI, once |
| Anthropic model access for the account | Bedrock console, once |
| Stockfish for local runs, path in `.env` | stockfishchess.org |
| Linux Stockfish bundle for the analyser zip | stockfishchess.org and the Ubuntu `libc6` package |
| `terraform apply` | a machine with the AWS profile |
| Confirm the budget and alarm emails | email inbox |
| GitHub repository variables and `github_repository` in tfvars | github.com |
| Lichess token, optional | lichess.org, then the SSM parameter (see [operations](OPERATIONS.md)) |
