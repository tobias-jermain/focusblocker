//! Windows hosts file management. Focus only ever touches its own tagged block
//! (CLAUDE.md): lines outside `# Focus [start]` / `# Focus [end]` are preserved
//! exactly. Writes are atomic — temp file then rename.

use std::path::PathBuf;

use crate::models::Rule;

const BLOCK_START: &str = "# Focus [start]";
const BLOCK_END: &str = "# Focus [end]";
const REDIRECT_IP: &str = "127.0.0.1";

pub fn hosts_path() -> PathBuf {
    // Honour SystemRoot rather than hardcoding C:.
    let root = std::env::var("SystemRoot").unwrap_or_else(|_| "C:\\Windows".to_string());
    PathBuf::from(root)
        .join("System32")
        .join("drivers")
        .join("etc")
        .join("hosts")
}

/// Build the deduplicated list of hostnames to block for the given rules.
/// Only enabled website rules contribute (app/firewall rules are v0.2).
pub fn domains_for_rules(rules: &[Rule]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();

    for rule in rules.iter().filter(|r| r.enabled && r.kind == "website") {
        let mut candidates: Vec<String> = if rule.subdomains.is_empty() {
            // No subdomains specified: block the bare domain and its www host.
            vec![rule.target.clone(), format!("www.{}", rule.target)]
        } else {
            rule.subdomains.clone()
        };

        candidates.retain(|d| !rule.exceptions.iter().any(|e| e == d));

        for d in candidates {
            let d = d.trim().to_lowercase();
            if !d.is_empty() && !out.contains(&d) {
                out.push(d);
            }
        }
    }

    out
}

/// Read the hosts file with the Focus block stripped out, returning the
/// surrounding content untouched.
fn read_without_block() -> Result<String, String> {
    let path = hosts_path();
    let content = std::fs::read_to_string(&path)
        .map_err(|e| format!("could not read hosts file: {e}"))?;

    let mut kept = String::new();
    let mut inside = false;
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed == BLOCK_START {
            inside = true;
            continue;
        }
        if trimmed == BLOCK_END {
            inside = false;
            continue;
        }
        if !inside {
            kept.push_str(line);
            kept.push('\n');
        }
    }
    // Normalise trailing whitespace to a single newline.
    Ok(format!("{}\n", kept.trim_end()))
}

fn write_atomic(content: &str) -> Result<(), String> {
    let path = hosts_path();
    let dir = path.parent().ok_or("invalid hosts path")?;
    let tmp = dir.join("hosts.focus.tmp");

    std::fs::write(&tmp, content).map_err(|e| format!("could not write temp hosts file: {e}"))?;
    // std::fs::rename replaces the destination on Windows.
    std::fs::rename(&tmp, &path).map_err(|e| format!("could not replace hosts file: {e}"))?;
    Ok(())
}

/// Write the Focus block containing the given domains. Replaces any existing
/// Focus block; leaves all other lines intact.
pub fn apply(domains: &[String]) -> Result<(), String> {
    let mut content = read_without_block()?;

    if !domains.is_empty() {
        content.push_str(BLOCK_START);
        content.push('\n');
        for d in domains {
            content.push_str(&format!("{REDIRECT_IP} {d}\n"));
        }
        content.push_str(BLOCK_END);
        content.push('\n');
    }

    write_atomic(&content)
}

/// Remove the Focus block entirely.
pub fn clear() -> Result<(), String> {
    let content = read_without_block()?;
    write_atomic(&content)
}
