import Foundation

public enum StepsCoreError: Error {
    case invalidPairing
    case invalidDate
    case invalidSteps
}

public struct JapanDay {
    public let start: Date
    public let end: Date
    public let label: String

    public static var calendar: Calendar {
        var value = Calendar(identifier: .gregorian)
        // JST is UTC+09:00 year-round.
        value.timeZone = TimeZone(secondsFromGMT: 9 * 3600)!
        return value
    }

    public static func containing(_ now: Date, offset: Int = 0) throws -> JapanDay {
        let calendar = Self.calendar
        guard let shifted = calendar.date(byAdding: .day, value: offset, to: now) else {
            throw StepsCoreError.invalidDate
        }
        let start = calendar.startOfDay(for: shifted)
        guard let end = calendar.date(byAdding: .day, value: 1, to: start) else {
            throw StepsCoreError.invalidDate
        }
        let formatter = DateFormatter()
        formatter.calendar = calendar
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = calendar.timeZone
        formatter.dateFormat = "yyyy-MM-dd"
        return JapanDay(start: start, end: end, label: formatter.string(from: start))
    }
}

public struct Pairing {
    private static let host = "satoshisuzuki3104.github.io"
    private static let path = "/study-portal/技術資格 Study Portal Ver.2.6.html"
    private static let prefix = "nx-steps-v1="
    private let token: String

    /// Accept only a NEXUS-issued template, never an arbitrary external URL.
    public init(template: String) throws {
        guard let url = URLComponents(string: template.trimmingCharacters(in: .whitespacesAndNewlines)),
              url.scheme == "https", url.host?.lowercased() == Self.host,
              url.user == nil, url.password == nil, url.port == nil, url.query == nil,
              url.path == Self.path,
              let fragment = url.fragment, fragment.hasPrefix(Self.prefix) else {
            throw StepsCoreError.invalidPairing
        }
        let fields = fragment.dropFirst(Self.prefix.count).split(separator: "/", omittingEmptySubsequences: false)
        guard fields.count == 3, fields[1] == "DATE", fields[2] == "STEPS" else {
            throw StepsCoreError.invalidPairing
        }
        try self.init(token: String(fields[0]))
    }

    public init(token: String) throws {
        guard token.utf8.count == 32,
              token.utf8.allSatisfy({ (48...57).contains($0) || (97...102).contains($0) }) else {
            throw StepsCoreError.invalidPairing
        }
        self.token = token
    }

    /// Only the locally generated token is stored in Keychain.
    public var keychainValue: String { token }

    public func transferURL(day: JapanDay, steps: Int) throws -> URL {
        guard (0...1_000_000).contains(steps) else { throw StepsCoreError.invalidSteps }
        var components = URLComponents()
        components.scheme = "https"
        components.host = Self.host
        components.path = Self.path
        components.fragment = Self.prefix + token + "/" + day.label + "/" + String(steps)
        guard let url = components.url else { throw StepsCoreError.invalidPairing }
        return url
    }
}
