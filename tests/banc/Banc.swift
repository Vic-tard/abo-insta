// FOU-135 (banc, étage 2 sans iOS) : rejoue ce que le VRAI lecteur a lu (étage 1) dans le VRAI cerveau de la coque
// (ExportProof pour la demande, ReadyProof pour le fichier prêt), recopié du bloc EXPORT-PROOF de WebViewController.swift.
// Entrée (stdin) : une liste de traces JSON. Sortie (stdout) : une ligne JSON par trace. Lancé par tests/banc/banc.test.mjs.
// Heure fixe : chaque trace part de `start` (heure de Paris), `t` = secondes écoulées.

struct BancStep: Decodable {
    let t: Double
    let kind: String          // avant | resume | apres | attente | rouvre
    let pending: [String]?
    let ready: [String]?
    let login: Bool?           // Instagram demande de se reconnecter (le lecteur voit un champ de mot de passe, pas la liste)
    let offline: Bool?         // pas de connexion internet
}
struct BancTrace: Decodable {
    let id: String
    let start: String         // « 2026-11-30T12:00:00 »
    let dayKnown: Bool        // la demande a été prouvée (jour connu) ; false : demande déjà en cours, jour lu dans la liste
    let steps: [BancStep]
}

var cal = Calendar(identifier: .gregorian)
cal.timeZone = TimeZone(identifier: "Europe/Paris")!
let fmt = DateFormatter()
fmt.calendar = cal; fmt.timeZone = cal.timeZone; fmt.locale = Locale(identifier: "en_US_POSIX")
fmt.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
let dayFmt = DateFormatter()
dayFmt.calendar = cal; dayFmt.timeZone = cal.timeZone; dayFmt.locale = Locale(identifier: "en_US_POSIX")
dayFmt.dateFormat = "dd/MM/yyyy"

let input = FileHandle.standardInput.readDataToEndOfFile()
let traces = try JSONDecoder().decode([BancTrace].self, from: input)
for trace in traces {
    let start = fmt.date(from: trace.start)!
    var proof = ExportProof()
    var ready = ReadyProof(day: trace.dayKnown ? start : nil)
    var out: [String: Any] = ["id": trace.id]
    var history: [String] = []
    for s in trace.steps {
        let now = start.addingTimeInterval(s.t)
        switch s.kind {
        case "avant":
            proof.saw(s.pending ?? [], now: now, calendar: cal)
            out["alreadyPending"] = proof.alreadyPending
            out["pendingToday"] = proof.pendingToday
        case "resume":
            proof.freeze()
        case "apres":
            let v = proof.verdict(s.pending, tapped: true, now: now, calendar: cal)
            out["proof"] = v == .confirmed ? "confirmed" : v == .toCheck ? "toCheck" : "none"
        case "rouvre":
            // L'app est fermée puis rouverte : seuls le jour, la référence, l'empreinte et l'ambiguïté sont gardés (comme ExportWatcher).
            ready = ReadyProof(day: ready.day, baseline: ready.baseline, signature: ready.signature, ambiguous: ready.ambiguous)
        default: // attente
            let p = s.pending, r = s.ready
            let hadBaseline = ready.baseline != nil
            // Comme ExportWatcher : la liste n'est relue que si elle a été lue (pas pendant une reconnexion ni hors ligne).
            if s.offline != true, let p, let r { ready.read(pending: p, ready: r, now: now, calendar: cal) }
            // Coque 25 (ExportWatcher.confirmUnsure) : la référence vient d'être fixée sur la carte du jour : demande confirmée.
            if !hadBaseline, ready.baseline != nil, out["confirmedAt"] == nil { out["confirmedAt"] = s.t }
            let v = ready.verdict(pending: s.offline == true ? nil : p, ready: s.offline == true ? nil : r, login: s.login == true,
                                  offline: s.offline == true, now: now, calendar: cal)
            history.append(v.rawValue)
            out["ready"] = v.rawValue
            out["expiry"] = ready.identifiedExpiry(ready: r ?? [], now: now, calendar: cal).map { dayFmt.string(from: $0) } ?? NSNull()
            out["baseline"] = ready.baseline ?? -1
            out["ambiguous"] = ready.ambiguous
        }
    }
    out["history"] = history
    let data = try JSONSerialization.data(withJSONObject: out, options: [.sortedKeys])
    print(String(data: data, encoding: .utf8)!)
}
