const fs = require("fs");
const path = require("path");

function loadEnvFile() {
  const file = path.join(__dirname, ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=]+?)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    const value = match[2].replace(/^(["'])(.*)\1$/, "$2");
    if (!process.env[match[1]]) process.env[match[1]] = value;
  }
}

loadEnvFile();

let cachedKey = null;
let cachedExpiresAt = 0;

function makeServiceError(message, fix, status) {
  const error = new Error(message || "The key service did not return an API key.");
  error.fix = fix || "Check KEYGEN_URL and KEYGEN_TOKEN, then try again.";
  error.status = status;
  return error;
}

async function getKey() {
  const now = Date.now();
  if (cachedKey && cachedExpiresAt - 60_000 > now) return cachedKey;

  const keygenUrl = (process.env.KEYGEN_URL || "").replace(/\/$/, "");
  const token = process.env.KEYGEN_TOKEN;
  if (!keygenUrl || !token) throw makeServiceError("Key service settings are missing.", "Add KEYGEN_URL and KEYGEN_TOKEN to .env.");

  let response;
  let payload = {};
  try {
    response = await fetch(`${keygenUrl}/api/lookup-key`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: "{}"
    });
    payload = await response.json();
  } catch (cause) {
    throw makeServiceError("The key service could not be reached.", cause.message);
  }

  if (!response.ok || !payload.apiKey) {
    const serviceError = payload.error || {};
    throw makeServiceError(
      typeof serviceError === "string" ? serviceError : serviceError.message,
      typeof serviceError === "string" ? undefined : serviceError.fix,
      response.status
    );
  }

  const expiresAt = Date.parse(payload.expiresAt);
  cachedKey = payload.apiKey;
  cachedExpiresAt = Number.isFinite(expiresAt) ? expiresAt : now + 10 * 60_000;
  return cachedKey;
}

function clearKeyCache() {
  cachedKey = null;
  cachedExpiresAt = 0;
}

module.exports = { getKey, clearKeyCache };
