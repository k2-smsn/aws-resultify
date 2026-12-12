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
  description = "Memory of the analyser in MB. Lambda gives one core for about every 1769 MB, and Stockfish runs four threads."
  type        = number
  default     = 6144
}

variable "github_repository" {
  description = "GitHub repository that deploys the site, as GitHub names it in its sign-in token: owner@ownerId/name@repoId. Empty makes no deploy role."
  type        = string
  default     = ""
}
