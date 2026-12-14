import Foundation
import CryptoKit

struct TotpConfig: Codable, Equatable {
    let secret: String
    let digits: Int
    let period: Int
    let algorithm: String
    let issuer: String?
    let account: String?

    init(
        secret: String,
        digits: Int = 6,
        period: Int = 30,
        algorithm: String = "SHA1",
        issuer: String? = nil,
        account: String? = nil
    ) {
        self.secret = secret
        self.digits = digits
        self.period = period
        self.algorithm = algorithm
        self.issuer = issuer
        self.account = account
    }
}

struct TotpLiveCode: Equatable {
    let code: String
    let remainingSeconds: Int
    let period: Int
    let issuer: String?
    let account: String?
}

/// RFC 6238 TOTP generator using Apple CryptoKit — 100% compatible with Windows & Android EasyPassword.
enum TotpGenerator {
    private static let base32Alphabet = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567")

    static func parseInput(_ raw: String) -> TotpConfig? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }

        if trimmed.lowercased().hasPrefix("otpauth://") {
            guard let components = URLComponents(string: trimmed),
                  components.host?.lowercased() == "totp" else {
                return nil
            }
            let queryItems = components.queryItems ?? []
            func q(_ name: String) -> String? {
                queryItems.first(where: { $0.name.lowercased() == name })?.value
            }
            guard let rawSecret = q("secret"),
                  let cleanSecret = sanitizeBase32(rawSecret) else {
                return nil
            }
            let digits = Int(q("digits") ?? "") ?? 6
            let period = Int(q("period") ?? "") ?? 30
            let algo = normalizeAlgorithm(q("algorithm") ?? "SHA1")
            let rawLabel = components.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            var issuer = q("issuer")
            var account: String? = rawLabel.isEmpty ? nil : rawLabel
            if let colonIdx = rawLabel.firstIndex(of: ":") {
                if issuer == nil {
                    issuer = String(rawLabel[..<colonIdx]).trimmingCharacters(in: .whitespaces)
                }
                account = String(rawLabel[rawLabel.index(after: colonIdx)...]).trimmingCharacters(in: .whitespaces)
            }
            return TotpConfig(
                secret: cleanSecret,
                digits: (6...8).contains(digits) ? digits : 6,
                period: (15...120).contains(period) ? period : 30,
                algorithm: algo,
                issuer: issuer,
                account: account
            )
        } else {
            guard let cleanSecret = sanitizeBase32(trimmed) else { return nil }
            return TotpConfig(secret: cleanSecret)
        }
    }

    static func extractFromExtraJson(_ extraJson: String) -> TotpConfig? {
        guard let data = extraJson.data(using: .utf8),
              let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let totp = root["totp"] as? [String: Any],
              let rawSecret = totp["secret"] as? String,
              let cleanSecret = sanitizeBase32(rawSecret) else {
            return nil
        }
        let digits = (totp["digits"] as? Int) ?? 6
        let period = (totp["period"] as? Int) ?? 30
        let algo = normalizeAlgorithm((totp["algorithm"] as? String) ?? "SHA1")
        let issuer = totp["issuer"] as? String
        let account = totp["account"] as? String
        return TotpConfig(
            secret: cleanSecret,
            digits: (6...8).contains(digits) ? digits : 6,
            period: (15...120).contains(period) ? period : 30,
            algorithm: algo,
            issuer: issuer,
            account: account
        )
    }

    static func mergeIntoExtraJson(existingJson: String, config: TotpConfig?) -> String {
        var root: [String: Any] = [:]
        if let data = existingJson.data(using: .utf8),
           let parsed = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            root = parsed
        }
        if let cfg = config {
            var totpObj: [String: Any] = [
                "secret": cfg.secret,
                "digits": cfg.digits,
                "period": cfg.period,
                "algorithm": cfg.algorithm
            ]
            if let issuer = cfg.issuer, !issuer.isEmpty { totpObj["issuer"] = issuer }
            if let account = cfg.account, !account.isEmpty { totpObj["account"] = account }
            root["totp"] = totpObj
        } else {
            root.removeValue(forKey: "totp")
        }
        guard let outData = try? JSONSerialization.data(withJSONObject: root, options: []),
              let outStr = String(data: outData, encoding: .utf8) else {
            return "{}"
        }
        return outStr
    }

    static func generate(config: TotpConfig, now: Date = Date()) -> TotpLiveCode? {
        guard let keyData = decodeBase32(config.secret), !keyData.isEmpty else { return nil }
        let period = max(config.period, 1)
        let epochSeconds = Int64(now.timeIntervalSince1970)
        var counter = UInt64(epochSeconds / Int64(period)).bigEndian
        let counterData = Data(bytes: &counter, count: MemoryLayout<UInt64>.size)

        let symKey = SymmetricKey(data: keyData)
        let digestBytes: [UInt8]
        switch config.algorithm {
        case "SHA256":
            digestBytes = Array(HMAC<SHA256>.authenticationCode(for: counterData, using: symKey))
        case "SHA512":
            digestBytes = Array(HMAC<SHA512>.authenticationCode(for: counterData, using: symKey))
        default:
            digestBytes = Array(HMAC<Insecure.SHA1>.authenticationCode(for: counterData, using: symKey))
        }

        guard let lastByte = digestBytes.last else { return nil }
        let offset = Int(lastByte & 0x0F)
        guard offset + 4 <= digestBytes.count else { return nil }

        let binary =
            (UInt32(digestBytes[offset] & 0x7F) << 24) |
            (UInt32(digestBytes[offset + 1]) << 16) |
            (UInt32(digestBytes[offset + 2]) << 8) |
            UInt32(digestBytes[offset + 3])

        let mod = UInt32(pow(10.0, Double(config.digits)))
        let otpInt = binary % mod
        let code = String(format: "%0*u", config.digits, otpInt)
        let remaining = period - Int(epochSeconds % Int64(period))

        return TotpLiveCode(
            code: code,
            remainingSeconds: remaining,
            period: period,
            issuer: config.issuer,
            account: config.account
        )
    }

    private static func normalizeAlgorithm(_ raw: String) -> String {
        let up = raw.uppercased().replacingOccurrences(of: "-", with: "")
        if up == "SHA256" || up == "SHA512" { return up }
        return "SHA1"
    }

    private static func sanitizeBase32(_ raw: String) -> String? {
        let cleaned = raw
            .uppercased()
            .replacingOccurrences(of: " ", with: "")
            .replacingOccurrences(of: "-", with: "")
            .replacingOccurrences(of: "=", with: "")
        guard cleaned.count >= 8 else { return nil }
        let validSet = Set(base32Alphabet)
        guard cleaned.allSatisfy({ validSet.contains($0) }) else { return nil }
        return cleaned
    }

    private static func decodeBase32(_ base32: String) -> Data? {
        var lookup: [Character: UInt8] = [:]
        for (idx, ch) in base32Alphabet.enumerated() {
            lookup[ch] = UInt8(idx)
        }
        var buffer: UInt32 = 0
        var bitsLeft: Int = 0
        var out = Data()
        for ch in base32 {
            guard let val = lookup[ch] else { return nil }
            buffer = (buffer << 5) | UInt32(val)
            bitsLeft += 5
            if bitsLeft >= 8 {
                bitsLeft -= 8
                out.append(UInt8((buffer >> bitsLeft) & 0xFF))
            }
        }
        return out
    }
}
