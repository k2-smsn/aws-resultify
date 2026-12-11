# TERRAFORM AND PROVIDER
# State lives in a versioned S3 bucket that was created by hand before the first run. S3-native locking
# (`use_lockfile`) guards it, so no DynamoDB lock table is needed.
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
    bucket       = "resultify-aws-tfstate-360289920069"
    key          = "resultify-aws/terraform.tfstate"
    region       = "ap-southeast-2"
    profile      = "resultify-aws"
    encrypt      = true
    use_lockfile = true
  }
}

# Terraform refuses to run against any account other than this project's own.
provider "aws" {
  profile             = "resultify-aws"
  region              = "ap-southeast-2"
  allowed_account_ids = ["360289920069"]

  default_tags {
    tags = {
      Project   = "resultify-aws"
      ManagedBy = "terraform"
    }
  }
}
