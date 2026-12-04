package com.anaquelcommerce.health;

import java.time.OffsetDateTime;

public record DatabaseInfo(String name, String version, OffsetDateTime serverTime, OffsetDateTime startedAt) {
}
