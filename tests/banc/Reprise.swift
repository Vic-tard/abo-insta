// FOU-135 (banc, étage 2) : ce que la VRAIE coque décide quand la page lui envoie exportResume ou exportEnded.
// Même chemin que WebViewController (case "exportResume" / "exportEnded") → ExportWatcher.resume / pageEnded → WatchSync,
// recopié du bloc EXPORT-PROOF. Entrée (stdin) : une liste de { id, msg, coque, now }. Sortie : une ligne JSON par cas.

struct Coque: Decodable {
    let hasWatch: Bool          // la coque suit déjà une demande
    let watchedAt: String?      // heure de la demande que la coque suit (ISO)
    let owner: String?          // compte de cette demande
    let endedFor: String?       // heure de la dernière demande terminée (ISO)
}
struct Cas: Decodable {
    let id: String
    let msg: [String: AnyDecodable]
    let coque: Coque
    let now: String
}
struct AnyDecodable: Decodable {
    let value: Any?
    init(from d: Decoder) throws {
        let c = try d.singleValueContainer()
        if let b = try? c.decode(Bool.self) { value = b } else if let s = try? c.decode(String.self) { value = s } else { value = nil }
    }
}
let cases = try JSONDecoder().decode([Cas].self, from: FileHandle.standardInput.readDataToEndOfFile())
for c in cases {
    let body = c.msg.mapValues { $0.value }
    let now = WatchSync.date(c.now)!
    var out: [String: Any] = ["id": c.id, "type": body["type"] as? String ?? ""]
    switch body["type"] as? String {
    case "exportResume":
        // ExportWatcher.resume : proven || unsure, hasWatch = une demande déjà suivie, endedFor.
        out["accepted"] = WatchSync.resumeAccepted(now: now, pageRequestedAt: WatchSync.date(body["requestedAt"] ?? nil),
            proven: body["proven"] as? Bool == true || body["unsure"] as? Bool == true, hasWatch: c.coque.hasWatch,
            endedFor: WatchSync.date(c.coque.endedFor))
    case "exportEnded":
        out["accepted"] = WatchSync.endAccepted(reason: body["reason"] as? String, sender: body["acct"] as? String,
            owner: c.coque.owner, pageRequestedAt: WatchSync.date(body["requestedAt"] ?? nil),
            watchedAt: WatchSync.date(c.coque.watchedAt), importedAt: WatchSync.date(body["importedAt"] ?? nil), now: now)
    default:
        out["accepted"] = false
    }
    print(String(data: try JSONSerialization.data(withJSONObject: out, options: [.sortedKeys]), encoding: .utf8)!)
}
