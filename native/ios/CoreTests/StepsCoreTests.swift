import XCTest
@testable import NexusStepsCore

final class StepsCoreTests: XCTestCase {
    private let template = "https://satoshisuzuki3104.github.io/study-portal/%E6%8A%80%E8%A1%93%E8%B3%87%E6%A0%BC%20Study%20Portal%20Ver.2.6.html#nx-steps-v1=0123456789abcdef0123456789abcdef/DATE/STEPS"

    func testJapanDayBoundary() throws {
        let instant = ISO8601DateFormatter().date(from: "2026-12-31T15:00:00Z")!
        let today = try JapanDay.containing(instant)
        XCTAssertEqual(today.label, "2027-01-01")
        XCTAssertEqual(today.end.timeIntervalSince(today.start), 86_400)
        XCTAssertEqual(try JapanDay.containing(instant, offset: -1).label, "2026-12-31")
    }

    func testPairingAndTransfer() throws {
        let value = try Pairing(template: template)
        let day = try JapanDay.containing(ISO8601DateFormatter().date(from: "2026-12-30T15:00:00Z")!)
        let result = try value.transferURL(day: day, steps: 8123)
        XCTAssertEqual(result.host, "satoshisuzuki3104.github.io")
        XCTAssertNil(result.query)
        XCTAssertEqual(result.fragment, "nx-steps-v1=0123456789abcdef0123456789abcdef/2026-12-31/8123")
        XCTAssertThrowsError(try Pairing(template: template.replacingOccurrences(of: "https://", with: "http://")))
        XCTAssertThrowsError(try Pairing(template: template.replacingOccurrences(of: "satoshisuzuki3104.github.io", with: "example.invalid")))
        XCTAssertThrowsError(try Pairing(template: template.replacingOccurrences(of: "/DATE/STEPS", with: "/2026-12-31/5000")))
        XCTAssertThrowsError(try value.transferURL(day: day, steps: -1))
    }
}
