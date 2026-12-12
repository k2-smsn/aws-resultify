# SHARED NAMES
# Every resource is named after the project, and bucket names carry the account id because S3 names are global.
locals {
  name       = "resultify-aws"
  account_id = var.account_id
}
