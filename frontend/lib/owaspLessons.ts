export type Lesson = {
  impact: string;
  rootCause: string;
  attackFlow: [string, string, string, string];
  flowLabels: [string, string, string, string];
  language: string;
  unsafeCode: string;
  safeCode: string;
  codeExplanation: string;
  exercise: string;
  cwe: string[];
  semgrepNote: string;
};

export const owaspLessons: Record<string, Lesson> = {
  "broken-access-control": {
    impact: "Vertrauliche Datensätze werden offengelegt, verändert oder gelöscht. Im Extremfall erhält ein normaler Benutzer Administratorrechte.",
    rootCause: "Die Anwendung prüft nur, ob jemand angemeldet ist, nicht ob genau dieser Benutzer die angeforderten Daten sehen darf.",
    attackFlow: ["Angreifer", "Fremde Dokument-ID", "API ohne Rechteprüfung", "Fremde Daten"],
    flowLabels: ["meldet sich an", "ändert /documents/42", "prüft nur Login", "antwortet mit Daten"],
    language: "Python · FastAPI",
    unsafeCode: `@app.get("/documents/{document_id}")
def get_document(document_id: int, db: Session = Depends(get_db)):
    # FALSCH: keine Prüfung, wem das Dokument gehört
    return db.get(Document, document_id)`,
    safeCode: `@app.get("/documents/{document_id}")
def get_document(
    document_id: int,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    document = db.scalar(select(Document).where(
        Document.id == document_id,
        Document.owner_id == user.id,
    ))
    if document is None:
        raise HTTPException(status_code=404)
    return document`,
    codeExplanation: "Die Datenbankabfrage filtert gleichzeitig nach Dokument-ID und Eigentümer. Dadurch gibt die API fremde Dokumente nicht heraus.",
    exercise: "Welche Abfrage müsste bei einem privaten Repository zusätzlich die user_id berücksichtigen?",
    cwe: ["CWE-862", "CWE-639"],
    semgrepNote: "Zugriffskontrollen erfordern Kontext über Rollen, Ressourcen und Berechtigungen. Statische Pattern-Regeln finden nicht alle Fehler."
  },
  "security-misconfiguration": {
    impact: "Angreifer sehen interne Informationen, nutzen unsichere Dienste oder greifen auf nicht geschützte Verwaltungsfunktionen zu.",
    rootCause: "Entwicklungsoptionen, Default-Konfigurationen und unnötige Berechtigungen gelangen in die Produktionsumgebung.",
    attackFlow: ["Deployment", "Debug aktiviert", "Fehlermeldung", "Interna offengelegt"],
    flowLabels: ["startet App", "unsicheres Setting", "zeigt Stacktrace", "Dateipfade/Details"],
    language: "Python · Flask",
    unsafeCode: `from flask import Flask
app = Flask(__name__)

if __name__ == "__main__":
    # FALSCH für den Produktivbetrieb
    app.run(host="0.0.0.0", debug=True)`,
    safeCode: `from flask import Flask
app = Flask(__name__)

# Start über einen Produktions-WSGI-Server,
# ohne aktivierten Flask-Debugger.
# Beispiel: gunicorn "app:app"`,
    codeExplanation: "Der interaktive Debugger darf nicht öffentlich erreichbar sein. Auch sichere Server-, Cookie- und Header-Einstellungen müssen geprüft werden.",
    exercise: "Suche in deiner Docker- und Framework-Konfiguration nach Debug-Flags, offenen Ports und Standardpasswörtern.",
    cwe: ["CWE-16", "CWE-489"],
    semgrepNote: "Konfigurationsregeln können bekannte gefährliche Einstellungen prüfen; die gesamte Bereitstellung wird dadurch nicht bewertet."
  },
  "software-supply-chain": {
    impact: "Ein kompromittiertes Paket kann Zugangsdaten stehlen, Daten verändern oder die Build-Umgebung manipulieren.",
    rootCause: "Unbekannte Abhängigkeiten oder unkontrollierte Versionen werden ohne Prüfung in den Build übernommen.",
    attackFlow: ["Paketquelle", "Manipuliertes Paket", "CI / Installation", "Schädlicher Code"],
    flowLabels: ["liefert Paket", "wird übernommen", "führt es aus", "läuft im Projekt"],
    language: "Shell · npm",
    unsafeCode: `# Riskant: Installation ohne feste Auflösung
npm install some-package@latest
# Änderungen werden vor dem Build nicht geprüft.`,
    safeCode: `# Lockfile ins Repository übernehmen und prüfen
npm ci
npm audit --audit-level=high
# Abhängigkeiten und CI-Rechte regelmäßig überprüfen.`,
    codeExplanation: "Ein Lockfile schafft reproduzierbare Installationen. Audits und Provenienz-/Integritätsprüfungen sind zusätzliche Maßnahmen; auch sie bieten keine absolute Sicherheit.",
    exercise: "Was passiert, wenn ein GitHub Actions Workflow untrusted Pull-Request-Code mit einem Schreib-Token ausführt?",
    cwe: ["CWE-829", "CWE-494"],
    semgrepNote: "Ein Semgrep-Quellcodescan ist kein Ersatz für Software-Composition-Analysis (SCA) oder Prüfungen der CI-Lieferkette."
  },
  "cryptographic-failures": {
    impact: "Sensible Daten wie Passwörter, Session-Tokens oder persönliche Informationen können mitgelesen oder missbraucht werden.",
    rootCause: "Unsichere Übertragung oder ungeeignete Speicherung und Verschlüsselung von Daten.",
    attackFlow: ["Browser", "Unverschlüsseltes HTTP", "Netzwerk", "Daten abgefangen"],
    flowLabels: ["sendet Daten", "ohne TLS", "Mitlesen möglich", "Vertraulichkeit weg"],
    language: "TypeScript · fetch",
    unsafeCode: `// FALSCH: vertrauliche Daten über HTTP senden
await fetch("http://api.example.test/login", {
  method: "POST",
  body: JSON.stringify({ username, password }),
});`,
    safeCode: `// HTTPS transportiert Daten mit TLS.
await fetch("https://api.example.test/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username, password }),
});
// Serverzertifikate prüfen und TLS korrekt konfigurieren.`,
    codeExplanation: "HTTPS schützt den Übertragungsweg. Passwörter auf dem Server zusätzlich mit einem geeigneten Passwort-Hashingverfahren speichern, nicht reversibel verschlüsseln.",
    exercise: "Warum reicht HTTPS allein nicht aus, um unsicher gespeicherte Passwörter zu schützen?",
    cwe: ["CWE-319", "CWE-327"],
    semgrepNote: "Eure Custom-Regeln können bestimmte unsichere HTTP-Muster erkennen; sie prüfen nicht die gesamte Kryptografie oder TLS-Konfiguration."
  },
  "injection": {
    impact: "Angreifer können Daten lesen oder verändern und unter Umständen Befehle auf dem Server ausführen.",
    rootCause: "Benutzereingaben werden mit Programmcode, SQL oder Shell-Befehlen zu einer ausführbaren Zeichenkette zusammengebaut.",
    attackFlow: ["Benutzereingabe", "SQL-Verkettung", "Datenbank", "Manipulierte Anfrage"],
    flowLabels: ["nicht vertrauenswürdig", "vermischt Daten/Code", "interpretiert SQL", "ungewollte Wirkung"],
    language: "Python · SQLite",
    unsafeCode: `def find_user(conn, username: str):
    # FALSCH: Eingabe wird direkt in SQL eingesetzt
    query = f"SELECT * FROM users WHERE name = '{username}'"
    return conn.execute(query).fetchall()`,
    safeCode: `def find_user(conn, username: str):
    # RICHTIG: Eingabe bleibt ein Datenwert
    query = "SELECT * FROM users WHERE name = ?"
    return conn.execute(query, (username,)).fetchall()`,
    codeExplanation: "Der SQL-Treiber trennt Abfragestruktur und übergebene Werte. Parameterbindung verhindert, dass der Benutzername als SQL-Syntax interpretiert wird.",
    exercise: "Welches Risiko entsteht, wenn subprocess mit shell=True und Benutzereingaben verwendet wird?",
    cwe: ["CWE-89", "CWE-78"],
    semgrepNote: "Konkrete Custom Rules vorhanden: python_sql_f_string, sql_string_concatenation, python_os_system und weitere."
  },
  "insecure-design": {
    impact: "Ein fachlicher Ablauf lässt Missbrauch zu, obwohl einzelne Codezeilen technisch korrekt implementiert sind.",
    rootCause: "Bedrohungen, Missbrauchsgrenzen und Sicherheitsanforderungen wurden bereits beim Entwurf übersehen.",
    attackFlow: ["Anforderung", "Kein Missbrauchsschutz", "Unbegrenzte Versuche", "Account-Missbrauch"],
    flowLabels: ["Login-Funktion", "Designlücke", "wird ausgenutzt", "Schaden"],
    language: "Python · Pseudocode",
    unsafeCode: `def reset_password(email):
    # FALSCH: beliebig viele Anfragen möglich
    send_reset_email(email)
    return {"message": "sent"}`,
    safeCode: `def reset_password(email, request):
    if rate_limited(request.ip, email):
        raise HTTPException(status_code=429)
    # Tokens kurzlebig und einmalig verwenden.
    send_reset_email_if_allowed(email)
    # Keine Auskunft über Existenz des Kontos geben.
    return {"message": "If registered, email sent"}`,
    codeExplanation: "Die Lösung benötigt Sicherheitsanforderungen für den gesamten Prozess, nicht nur einen Linter-Check: Begrenzungen, einmalige Tokens und neutral formulierte Antworten.",
    exercise: "Skizziere einen Abuse Case für einen unbegrenzt aufrufbaren Passwort-Reset-Endpunkt.",
    cwe: ["CWE-841", "CWE-799"],
    semgrepNote: "Designmängel benötigen Architektur- und Prozessanalysen; einfache statische Regeln können sie nur teilweise unterstützen."
  },
  "authentication-failures": {
    impact: "Fremde Personen können Konten übernehmen oder sich als andere Benutzer ausgeben.",
    rootCause: "Ungeeignete Speicherung von Passwörtern, fehlende Session-Sicherheit oder unzureichende Authentifizierungsmaßnahmen.",
    attackFlow: ["Benutzer", "Schwache Anmeldung", "Gestohlene Zugangsdaten", "Kontenübernahme"],
    flowLabels: ["meldet sich an", "unsicher umgesetzt", "werden missbraucht", "unbefugter Zugriff"],
    language: "Python · Passwortprüfung",
    unsafeCode: `# FALSCH: Klartextvergleich mit gespeichertem Passwort
if password == user.password:
    create_session(user)`,
    safeCode: `# Passwort-Hash beim Registrieren mit Argon2id erzeugen.
# Bei der Anmeldung den gespeicherten Hash prüfen:
from argon2 import PasswordHasher

ph = PasswordHasher()
try:
    ph.verify(user.password_hash, password)
except Exception:
    raise HTTPException(status_code=401)
create_session(user)
# Zusätzlich MFA, Rate-Limits und sichere Cookies einsetzen.`,
    codeExplanation: "Ein Passwort-Hash ist kein Klartextpasswort. Argon2id wurde für Passwort-Hashing entworfen. Das Beispiel setzt das separat installierte Paket argon2-cffi voraus.",
    exercise: "Warum sind Access Tokens im GitHub-Repository besonders problematisch?",
    cwe: ["CWE-287", "CWE-256"],
    semgrepNote: "Eure Custom-Regeln finden bestimmte hardcodierte Passwörter und Tokens; sie ersetzen keine Prüfung der Authentifizierungslogik."
  },
  "integrity-failures": {
    impact: "Manipulierte Daten oder Updates können unerwünschte Aktionen, Codeausführung oder falsche Ergebnisse verursachen.",
    rootCause: "Die Anwendung vertraut fremden Daten oder Artefakten, ohne Herkunft und Integrität ausreichend zu überprüfen.",
    attackFlow: ["Externe Datei", "Ungeprüfter Inhalt", "Deserialisierung", "Unsicherer Zustand"],
    flowLabels: ["nicht vertrauenswürdig", "wird übernommen", "interpretiert Inhalt", "manipuliert System"],
    language: "Python · Deserialisierung",
    unsafeCode: `import pickle

def read_session(raw: bytes):
    # FALSCH: pickle für untrusted Daten
    return pickle.loads(raw)`,
    safeCode: `import json

def read_session(raw: bytes):
    data = json.loads(raw.decode("utf-8"))
    if not isinstance(data, dict):
        raise ValueError("Unexpected format")
    # JSON-Schema / Datentypen und Berechtigungen prüfen.
    return data`,
    codeExplanation: "Pickle ist nicht für untrusted Daten gedacht. JSON interpretiert keine Python-Objektkonstruktion; die Inhalte benötigen trotzdem Validierung und ggf. Authentizitätsschutz.",
    exercise: "Welche zusätzliche Prüfung wäre nötig, wenn ein Update-Paket von einem Download-Server kommt?",
    cwe: ["CWE-502", "CWE-345"],
    semgrepNote: "Einige Semgrep-Regeln können bekannte Deserialisierungsmuster erkennen; die aktuell eingebundenen Regeln müssen einzeln geprüft werden."
  },
  "logging-alerting": {
    impact: "Angriffe bleiben unbemerkt und können nicht zuverlässig untersucht oder beantwortet werden.",
    rootCause: "Wichtige Ereignisse werden nicht oder ohne Sicherheitskontext protokolliert; Alarme und Reaktionsprozesse fehlen.",
    attackFlow: ["Fehlversuche", "Keine Ereignisse", "Kein Alarm", "Angriff unentdeckt"],
    flowLabels: ["wiederholte Logins", "Monitoring fehlt", "niemand reagiert", "Schaden wächst"],
    language: "Python · Logging",
    unsafeCode: `def login_failed(username):
    # FALSCH: sicherheitsrelevantes Ereignis ignoriert
    pass`,
    safeCode: `import logging
logger = logging.getLogger("security")

def login_failed(user_id, request_id):
    logger.warning(
        "login_failed user=%s request=%s",
        user_id,
        request_id,
    )
    # Alarmierung bei Häufung im Monitoring konfigurieren.
    # Niemals Passwort oder Tokens ins Log schreiben.`,
    codeExplanation: "Strukturierte Logs helfen bei Auswertung und Incident Response. Sie müssen vor unberechtigtem Zugriff geschützt sein und dürfen keine Secrets enthalten.",
    exercise: "Welche drei Ereignisse würdest du in einer GitHub-OAuth-Anwendung sicher protokollieren?",
    cwe: ["CWE-778", "CWE-223"],
    semgrepNote: "Quellcodeanalyse allein kann die Funktion einer echten Alarmierung und die Vollständigkeit von Ereignisprotokollen nicht bestätigen."
  },
  "exceptional-conditions": {
    impact: "Fehlerzustände können Sicherheitskontrollen aushebeln, Daten verfälschen oder vertrauliche Details offenlegen.",
    rootCause: "Ausnahmen werden zu breit abgefangen oder führen fälschlicherweise dazu, dass die Anwendung eine geschützte Aktion erlaubt.",
    attackFlow: ["Anfrage", "Prüfung wirft Fehler", "Unsicherer Fallback", "Zugriff erlaubt"],
    flowLabels: ["fordert Zugriff", "Dienst nicht erreichbar", "fail open", "Sicherheitslücke"],
    language: "Python · Berechtigungen",
    unsafeCode: `def may_access(user, document):
    try:
        return policy_service.allows(user, document)
    except Exception:
        # FALSCH: bei Fehler automatisch freigeben
        return True`,
    safeCode: `def may_access(user, document):
    try:
        return policy_service.allows(user, document)
    except PolicyServiceError:
        logger.exception("Permission check unavailable")
        # Sicheres Default-Verhalten: verweigern
        return False`,
    codeExplanation: "Bei Ausfall einer Sicherheitskontrolle gilt fail closed. Fehler gezielt behandeln, loggen und den Zustand sauber zurückmelden.",
    exercise: "Warum ist `except Exception: return True` bei einer Rechteprüfung gefährlich?",
    cwe: ["CWE-703", "CWE-755"],
    semgrepNote: "Ausnahmebehandlung lässt sich teilweise über Pattern-Regeln prüfen; die Semantik eines Fail-open-Verhaltens braucht zusätzlichen Kontext."
  },
};
