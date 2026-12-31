import Foundation
import Security

enum PairingVaultError: Error {
    case unavailable
}

enum PairingVault {
    private static let service = "com.nexus.steps.local.pairing"
    private static let account = "pairing-v1"
    private static var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: account]
    }

    static func load() throws -> Pairing? {
        var request = query
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        let status = SecItemCopyMatching(request as CFDictionary, &result)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = result as? Data,
              let token = String(data: data, encoding: .utf8) else {
            throw PairingVaultError.unavailable
        }
        return try Pairing(token: token)
    }

    static func save(_ pairing: Pairing) throws {
        let value = Data(pairing.keychainValue.utf8)
        let status = SecItemUpdate(query as CFDictionary,
                                  [kSecValueData as String: value] as CFDictionary)
        if status == errSecItemNotFound {
            var request = query
            request[kSecValueData as String] = value
            request[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            guard SecItemAdd(request as CFDictionary, nil) == errSecSuccess else {
                throw PairingVaultError.unavailable
            }
        } else if status != errSecSuccess {
            throw PairingVaultError.unavailable
        }
    }

    static func clear() throws {
        let status = SecItemDelete(query as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw PairingVaultError.unavailable
        }
    }
}
