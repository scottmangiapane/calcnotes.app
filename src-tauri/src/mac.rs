use tauri::menu::{HELP_SUBMENU_ID, Menu, MenuEvent, MenuItem, PredefinedMenuItem};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder, Window, WindowEvent, Wry};
use tauri_plugin_opener::OpenerExt;

const EXPORT_NOTES: &str = "export-notes";
const GUIDE: &str = "guide";
const GUIDE_URL: &str = "https://mathjs.org/docs/expressions/syntax.html";
const IMPORT_NOTES: &str = "import-notes";
const NEW_NOTE: &str = "new-note";
const OPEN_NOTE: &str = "open-note";
const SETTINGS: &str = "settings";
const SOURCE: &str = "source";
const SOURCE_URL: &str = "https://github.com/scottmangiapane/calcnotes.app";
const WELCOME_NOTE: &str = "welcome-note";

pub fn menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
  let menu = Menu::default(app)?;

  if let Some(app_menu) = menu.items()?.first().and_then(|item| item.as_submenu()) {
    let settings = MenuItem::with_id(app, SETTINGS, "Settings…", true, Some("Cmd+,"))?;
    app_menu.insert_items(&[&settings, &PredefinedMenuItem::separator(app)?], 2)?;
  }

  if let Some(file_menu) = menu.items()?.get(1).and_then(|item| item.as_submenu()) {
    let new_note = MenuItem::with_id(app, NEW_NOTE, "New Note", true, Some("Cmd+N"))?;
    let open_note = MenuItem::with_id(app, OPEN_NOTE, "Open Note…", true, Some("Cmd+O"))?;
    let export_notes = MenuItem::with_id(app, EXPORT_NOTES, "Export Notes…", true, None::<&str>)?;
    let import_notes = MenuItem::with_id(app, IMPORT_NOTES, "Import Notes…", true, None::<&str>)?;
    file_menu.insert_items(
      &[
        &new_note,
        &open_note,
        &PredefinedMenuItem::separator(app)?,
        &import_notes,
        &export_notes,
        &PredefinedMenuItem::separator(app)?,
      ],
      0,
    )?;
  }

  let help = menu.get(HELP_SUBMENU_ID);
  if let Some(help_menu) = help.as_ref().and_then(|item| item.as_submenu()) {
    help_menu.append_items(&[
      &MenuItem::with_id(app, WELCOME_NOTE, "Welcome Note", true, None::<&str>)?,
      &MenuItem::with_id(app, GUIDE, "Functions and Units", true, None::<&str>)?,
      &PredefinedMenuItem::separator(app)?,
      &MenuItem::with_id(app, SOURCE, "CalcNotes on GitHub", true, None::<&str>)?,
    ])?;
  }

  Ok(menu)
}

pub fn on_menu_event(app: &AppHandle, event: MenuEvent) {
  let result = match event.id().as_ref() {
    item @ (EXPORT_NOTES | IMPORT_NOTES | NEW_NOTE | OPEN_NOTE | WELCOME_NOTE) => tell_main_window(app, item).map_err(|error| error.to_string()),
    SETTINGS => open_settings(app).map_err(|error| error.to_string()),
    GUIDE => open_url(app, GUIDE_URL),
    SOURCE => open_url(app, SOURCE_URL),
    _ => Ok(()),
  };
  if let Err(error) = result {
    log::error!("{error}");
  }
}

// Otherwise an open settings window would keep the app running without its main window.
pub fn on_window_event(window: &Window, event: &WindowEvent) {
  if window.label() == "main" && matches!(event, WindowEvent::Destroyed) {
    if let Some(settings) = window.get_webview_window(SETTINGS) {
      let _ = settings.close();
    }
  }
}

fn open_url(app: &AppHandle, url: &str) -> Result<(), String> {
  app
    .opener()
    .open_url(url, None::<&str>)
    .map_err(|error| error.to_string())
}

fn tell_main_window(app: &AppHandle, item: &str) -> tauri::Result<()> {
  if let Some(window) = app.get_webview_window("main") {
    window.unminimize()?;
    window.set_focus()?;
    window.emit_to("main", item, ())?;
  }
  Ok(())
}

fn open_settings(app: &AppHandle) -> tauri::Result<()> {
  if let Some(window) = app.get_webview_window(SETTINGS) {
    return window.set_focus();
  }

  // The page shows the window once it has drawn itself in the right theme.
  WebviewWindowBuilder::new(app, SETTINGS, WebviewUrl::App("index.html?settings".into()))
    .title("Settings")
    .inner_size(400.0, 530.0)
    .resizable(false)
    .minimizable(false)
    .maximizable(false)
    .visible(false)
    .center()
    .build()?;
  Ok(())
}
