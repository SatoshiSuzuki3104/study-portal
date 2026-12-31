import Foundation
import HealthKit

struct StepSnapshot {
    let day: JapanDay
    let count: Int
    let readAt: Date
}

enum ReaderError: Error {
    case unavailable
    case noData
    case invalidQuantity
}

@MainActor
final class HealthKitReader {
    private let store = HKHealthStore()

    func read(offset: Int) async throws -> StepSnapshot {
        guard HKHealthStore.isHealthDataAvailable(),
              let stepType = HKObjectType.quantityType(forIdentifier: .stepCount) else {
            throw ReaderError.unavailable
        }
        // Only step-count READ authorization. Never request write access or other health types.
        try await store.requestAuthorization(toShare: [], read: [stepType])
        let now = Date()
        let day = try JapanDay.containing(now, offset: offset)
        let end = min(now, day.end)
        guard end > day.start else { throw ReaderError.noData }
        let predicate = HKQuery.predicateForSamples(withStart: day.start, end: end, options: [])
        let samplePredicate = HKSamplePredicate.quantitySample(type: stepType, predicate: predicate)
        // HealthKit aggregates by interval and merges sources; do not sum raw phone/watch samples.
        let descriptor = HKStatisticsCollectionQueryDescriptor(
            predicate: samplePredicate,
            options: .cumulativeSum,
            anchorDate: day.start,
            intervalComponents: DateComponents(calendar: JapanDay.calendar,
                                               timeZone: JapanDay.calendar.timeZone,
                                               day: 1)
        )
        let result = try await descriptor.result(for: store)
        guard let value = result.statistics(for: day.start)?.sumQuantity()?.doubleValue(for: .count()) else {
            // HealthKit intentionally does not expose read-denial status. Missing is not zero.
            throw ReaderError.noData
        }
        guard value.isFinite, value >= 0, value <= 1_000_000 else {
            throw ReaderError.invalidQuantity
        }
        // Step counts are integral. Never assume an absent observation is an actual zero.
        return StepSnapshot(day: day, count: Int(value.rounded()), readAt: now)
    }
}
