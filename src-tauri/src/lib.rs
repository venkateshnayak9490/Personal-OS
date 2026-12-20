//! Personal OS desktop shell: the same web app, plus what a browser can't do.
//! - Ctrl+Alt+T / N / I open a small quick-capture window from anywhere.
//! - Closing the main window keeps the app in the tray, so hotkeys and reminders keep working.
//! - A second launch focuses the running app instead of starting another.
//! - `personal-os.exe --capture=task|note|idea` opens only the capture window (for Start menu shortcuts).
//! - The sign-in email's link (`app.personalos.desktop://signin`) opens the app, which finishes signing in.

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_deep_link::DeepLinkExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const HOTKEYS: [(Code, &str); 3] = [(Code::KeyT, "task"), (Code::KeyN, "note"), (Code::KeyI, "idea")];

/// The kind from a `--capture=<kind>` argument. Only known kinds: the value ends up in a script.
fn capture_arg(args: &[String]) -> Option<&'static str> {
    let kind = args.iter().find_map(|a| a.strip_prefix("--capture="))?;
    HOTKEYS.iter().map(|(_, k)| *k).find(|k| *k == kind)
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// One capture window at a time: another hotkey while it's open switches it to that kind.
fn open_capture(app: &AppHandle, kind: &str) {
    if let Some(w) = app.get_webview_window("capture") {
        let _ = w.eval(&format!("location.replace('/capture?kind={kind}')"));
        let _ = w.show();
        let _ = w.set_focus();
        return;
    }
    let url = WebviewUrl::App(format!("capture?kind={kind}").into());
    let built = WebviewWindowBuilder::new(app, "capture", url)
        .title("Quick capture")
        .inner_size(500.0, 340.0)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .center()
        .focused(true)
        .build();
    if let Err(e) = built {
        eprintln!("quick capture window: {e}");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let hotkeys = tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, shortcut, event| {
            if event.state() != ShortcutState::Pressed {
                return;
            }
            for (code, kind) in HOTKEYS {
                if shortcut.matches(Modifiers::CONTROL | Modifiers::ALT, code) {
                    open_capture(app, kind);
                }
            }
        })
        .build();

    tauri::Builder::default()
        // Must be the first plugin: a second launch hands over to the running app and exits.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| match capture_arg(&args) {
            Some(kind) => open_capture(app, kind),
            None => show_main(app),
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(hotkeys)
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            // Points the sign-in link's scheme at this exe (current user only), so a moved build still works.
            if let Err(e) = app.deep_link().register_all() {
                eprintln!("sign-in link: {e}");
            }
            // The main window starts hidden, so a capture-only launch doesn't flash it.
            match capture_arg(&std::env::args().collect::<Vec<_>>()) {
                Some(kind) => open_capture(app.handle(), kind),
                None => show_main(app.handle()),
            }
            for (code, kind) in HOTKEYS {
                // Another program may own the key already; the rest of the app still works.
                if let Err(e) = app.global_shortcut().register(Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), code)) {
                    eprintln!("hotkey for quick {kind}: {e}");
                }
            }

            let open = MenuItem::with_id(app, "open", "Open Personal OS", true, None::<&str>)?;
            let task = MenuItem::with_id(app, "task", "Quick task", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &task, &quit])?;
            let mut tray = TrayIconBuilder::with_id("main")
                .tooltip("Personal OS")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => show_main(app),
                    "task" => open_capture(app, "task"),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("Personal OS failed to start");
}

#[cfg(test)]
mod tests {
    use super::capture_arg;

    #[test]
    fn capture_arg_accepts_only_known_kinds() {
        let args = |a: &str| vec!["personal-os.exe".to_string(), a.to_string()];
        assert_eq!(capture_arg(&args("--capture=idea")), Some("idea"));
        assert_eq!(capture_arg(&args("--capture=');alert(1)//")), None);
        assert_eq!(capture_arg(&args("--other")), None);
    }
}
