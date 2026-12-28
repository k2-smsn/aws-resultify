variable "account_id" {
  description = "The AWS account this stack belongs to. Terraform refuses to run against any other, and bucket names carry it."
  type        = string

  validation {
    condition     = can(regex("^[0-9]{12}$", var.account_id))
    error_message = "The account id is 12 digits."
  }
}

variable "aws_region" {
  description = "The region of every resource. The writer's Bedrock inference profile in pipeline/src/config.ts must be offered there."
  type        = string
  default     = "ap-southeast-2"
}

variable "aws_profile" {
  description = "The AWS CLI profile Terraform signs in with. Null uses the default credential chain, such as AWS_PROFILE."
  type        = string
  default     = null
}

variable "budget_limit_usd" {
  description = "Monthly cost limit of the whole account in USD. The budget emails at 80 percent of actual spend and at 100 percent of the forecast."
  type        = string
  default     = "10"
}

variable "alert_email" {
  description = "Email address that receives the budget alerts and the alarms. Set it in the git-ignored terraform.tfvars."
  type        = string
}

variable "analyser_architecture" {
  description = "CPU architecture of the analyser, which must match the Stockfish binary in its zip: x86_64 or arm64."
  type        = string
  default     = "x86_64"

  validation {
    condition     = contains(["x86_64", "arm64"], var.analyser_architecture)
    error_message = "The analyser architecture is x86_64 or arm64."
  }
}

variable "analyser_memory_mb" {
  description = "Memory of the analyser in MB. Lambda gives one core for about every 1769 MB, and Stockfish runs one thread, so less than that slows it down."
  type        = number
  default     = 6144
}

variable "github_repository" {
  description = "GitHub repository that deploys the site, as GitHub names it in its sign-in token: owner@ownerId/name@repoId. Empty makes no deploy role."
  type        = string
  default     = ""
}
