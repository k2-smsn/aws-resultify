# GAME TABLE
# One row per game (`GAME#{id} / GAME`) and one run state row (`RUN#state / RUN`). Only done games carry `dayKey`
# and `eventKey`, so both indexes are sparse: the publisher reads the last days and one event's games without a
# scan. The stream sends each new row image to the publisher. The key names match `TABLE_KEYS` in
# `pipeline/src/storage/dynamo-table.ts`.
resource "aws_dynamodb_table" "games" {
  name         = "${local.name}-games"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"

  stream_enabled   = true
  stream_view_type = "NEW_IMAGE"

  attribute {
    name = "pk"
    type = "S"
  }
  attribute {
    name = "sk"
    type = "S"
  }
  attribute {
    name = "dayKey"
    type = "S"
  }
  attribute {
    name = "eventKey"
    type = "S"
  }

  global_secondary_index {
    name            = "byDate"
    projection_type = "ALL"
    key_schema {
      attribute_name = "dayKey"
      key_type       = "HASH"
    }
    key_schema {
      attribute_name = "pk"
      key_type       = "RANGE"
    }
  }

  global_secondary_index {
    name            = "byEvent"
    projection_type = "ALL"
    key_schema {
      attribute_name = "eventKey"
      key_type       = "HASH"
    }
    key_schema {
      attribute_name = "pk"
      key_type       = "RANGE"
    }
  }

  point_in_time_recovery {
    enabled = true
  }
}
