# TERRAFORM AND PROVIDER
# State lives in a versioned S3 bucket that was created by hand before the first run. S3-native locking
# (`use_lockfile`) guards it, so no DynamoDB lock table is needed. The bucket, region and profile of the state are
# given at init from the git-ignored `backend.hcl`, written like `backend.hcl.example`.
terraform {
  required_version = ">= 1.16"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.7"
    }
  }

  backend "s3" {
    key          = "resultify-aws/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}

# Terraform refuses to run against any account other than this project's own.
provider "aws" {
  profile             = var.aws_profile
  region              = var.aws_region
  allowed_account_ids = [var.account_id]

  default_tags {
    tags = {
      Project   = "resultify-aws"
      ManagedBy = "terraform"
    }
  }
}
