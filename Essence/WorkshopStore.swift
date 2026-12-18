import Foundation

/// A single small, atomic snapshot keeps the two ends of a transfer in sync.
struct WorkshopStore {
    private let directory: URL

    init() {
        #if DEBUG && targetEnvironment(simulator)
        if let value = ProcessInfo.processInfo.environment["ESSENCE_TEST_SESSION"],
           let id = UUID(uuidString: value) {
            directory = URL.temporaryDirectory.appendingPathComponent(id.uuidString)
            return
        }
        #endif
        directory = URL.applicationSupportDirectory
    }

    private var file: URL { directory.appendingPathComponent("workshop-v3.json") }

    func restore() throws -> Data? {
        do {
            let data = try Data(contentsOf: file)
            return Self.isSnapshot(data) ? data : nil
        } catch CocoaError.fileReadNoSuchFile {
            return nil
        }
    }

    func save(_ json: String) throws {
        let data = Data(json.utf8)
        guard Self.isSnapshot(data) else { throw CocoaError(.fileWriteUnknown) }
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        try data.write(to: file, options: .atomic)
    }

    // Check the envelope here. The game's stock validator also checks each
    // copy and verifies conservation of every essence before applying a save.
    private static func isSnapshot(_ data: Data) -> Bool {
        guard data.count <= 64 * 1024,
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let workshop = json["workshop"] as? [String: Any],
              workshop["version"] as? Int == 3,
              (workshop["objects"] as? [Any])?.count == 15,
              (workshop["slots"] as? [Any])?.count == 15,
              let tanks = workshop["tanks"] as? [Any],
              (3...4).contains(tanks.count),
              json["journal"] is [String: Any] else { return false }
        return true
    }
}
