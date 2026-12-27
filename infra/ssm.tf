# LICHESS TOKEN
# An optional Lichess token, which raises the planner's rate limit. It needs the `study:read` scope, because Lichess
# refuses to show a broadcast to a token without it. The parameter starts as `none`, which means no token, and a person
# sets the real value with the AWS CLI. Terraform then leaves the value alone.
resource "aws_ssm_parameter" "lichess_token" {
  name        = "/${local.name}/lichess-token"
  description = "Lichess API token with only the study:read scope, or none."
  type        = "SecureString"
  value       = "none"

  lifecycle {
    ignore_changes = [value]
  }
}
