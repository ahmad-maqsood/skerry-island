//! The published plugin index is signed with the key that signs app updates. The index names
//! every package's SHA-256, so checking its signature covers the packages as well.
//!
//! Without this, whoever can replace the files of a GitHub release could replace a package and
//! the hash that vouches for it together.

use base64::{engine::general_purpose::STANDARD, Engine};
use minisign_verify::{PublicKey, Signature};

/// A signature file is a few hundred bytes.
pub(super) const SIGNATURE_LIMIT: u64 = 4096;

/// The update public key, as `TAURI_UPDATER_PUBKEY` held it when the app was built.
const RELEASE_KEY: Option<&str> = option_env!("TAURI_UPDATER_PUBKEY");

/// Checks the published index against its `.sig`. A debug build made without a key accepts it
/// unchecked, so development needs no secrets; a release build made without one refuses.
pub(super) fn check_published(index: &[u8], signature: &[u8]) -> Result<(), String> {
    match RELEASE_KEY.map(str::trim).filter(|key| !key.is_empty()) {
        Some(key) => verify(index, signature, key),
        None if cfg!(debug_assertions) => Ok(()),
        None => Err("This build has no key to check the plugin index with".into()),
    }
}

/// `key` and `signature` are in the form `tauri signer` writes: a minisign file, in base64.
fn verify(data: &[u8], signature: &[u8], key: &str) -> Result<(), String> {
    let text = |encoded: &[u8]| -> Result<String, String> {
        let bytes = STANDARD.decode(encoded.trim_ascii()).map_err(|e| e.to_string())?;
        String::from_utf8(bytes).map_err(|e| e.to_string())
    };
    let key = PublicKey::decode(&text(key.as_bytes())?).map_err(|e| e.to_string())?;
    let signature = Signature::decode(&text(signature)?).map_err(|e| e.to_string())?;
    key.verify(data, &signature, true).map_err(|_| "The plugin index signature does not match".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    // Made with `tauri signer` and a key that was thrown away afterwards.
    const KEY: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDc3NkJDQzE2NUFEQkM0REUKUldUZXhOdGFGc3hyZHpRUHdwQ0FOYTlFTUsrN2hKVXBDUmJEMXNNWHZ5QW8vNm1wN2lwQTFpTlAK";
    const SIGNATURE: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVUZXhOdGFGc3hyZDFzMkRaeWFSNXc4TUM3NEIwTUJhbGwxeUgwRVh3c2JFb05lWHdhMmdlRG9aS1I4bm92M2wrNWMwNW9xUDdnVy85V0w4bTc1U2c3QVhEdzRJYktxTkFFPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzk4NDM0ODY4CWZpbGU6aW5kZXguanNvbgpMQmVnT2JCZ1hUNmlvbnkxemo0N2k0OWR6cVdYaVNDTWNKRWJscUp1b016S3FNaW80dDdtbDg0WTkyTlNNOXhmVndJaG04QjhqaDJQN3JvSmZteG1Cdz09Cg==";
    const INDEX: &[u8] = b"[{\"id\":\"fixture\"}]\n";

    #[test]
    fn a_signed_index_is_accepted() {
        assert!(verify(INDEX, format!("{SIGNATURE}\n").as_bytes(), KEY).is_ok());
    }

    #[test]
    fn a_changed_index_or_a_broken_signature_is_refused() {
        assert!(verify(b"[{\"id\":\"changed\"}]\n", SIGNATURE.as_bytes(), KEY).is_err());
        assert!(verify(INDEX, b"not a signature", KEY).is_err());
        assert!(verify(INDEX, SIGNATURE.as_bytes(), "").is_err());
    }
}
