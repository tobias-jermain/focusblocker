//! Tiny local HTTP server that serves the Focus blocking page.
//!
//! Blocked domains are pointed at 127.0.0.1 in the hosts file; this server
//! answers on `127.0.0.1:7878` (per CLAUDE.md / blueprint §3.3). Note: a
//! browser requesting a blocked site hits port 80/443, so transparently
//! serving this page for those requests is a follow-up (a port-80 listener or
//! local proxy). For now the page is reachable directly for preview/testing.

use axum::{response::Html, Router};

const BIND_ADDR: &str = "127.0.0.1:7878";

// Bundled at compile time so the installed app needs no side files.
const BLOCKING_PAGE: &str = include_str!("../../blocking-page/index.html");

async fn serve_page() -> Html<&'static str> {
    Html(BLOCKING_PAGE)
}

/// Run the server forever. Intended to be spawned on the async runtime; binding
/// failures are logged and swallowed so the UI still launches.
pub async fn run() {
    let app = Router::new().fallback(serve_page);

    match tokio::net::TcpListener::bind(BIND_ADDR).await {
        Ok(listener) => {
            if let Err(e) = axum::serve(listener, app).await {
                eprintln!("Focus blocking-page server stopped: {e}");
            }
        }
        Err(e) => eprintln!("Focus could not bind {BIND_ADDR}: {e}"),
    }
}
