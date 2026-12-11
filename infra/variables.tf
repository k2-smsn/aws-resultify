variable "budget_limit_usd" {
  description = "Monthly cost limit of the whole account in USD. The budget emails at 80 percent of actual spend and at 100 percent of the forecast."
  type        = string
  default     = "10"
}

variable "alert_email" {
  description = "Email address that receives the budget alerts. Set it in the git-ignored terraform.tfvars."
  type        = string
}
