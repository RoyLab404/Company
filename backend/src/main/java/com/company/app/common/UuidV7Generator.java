package com.company.app.common;

import com.github.f4b6a3.uuid.UuidCreator;

import java.util.UUID;

/**
 * Generates time-ordered UUIDv7 identifiers for public API exposure
 * without sequential enumeration risk while preserving B-Tree locality.
 */
public final class UuidV7Generator {

    private UuidV7Generator() {
    }

    public static UUID next() {
        return UuidCreator.getTimeOrderedEpoch();
    }
}
