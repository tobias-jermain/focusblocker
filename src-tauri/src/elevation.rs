//! Privilege detection. Editing the hosts file requires administrator rights;
//! the UI surfaces a warning when not elevated.

use is_elevated::is_elevated as check;

pub fn is_elevated() -> bool {
    check()
}
