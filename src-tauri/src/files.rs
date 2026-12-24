use std::fs;

use tauri::Window;
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};

#[tauri::command]
pub fn save_file(window: Window, name: String, contents: String) {
  let dialog = window.dialog().clone();
  window
    .dialog()
    .file()
    .set_parent(&window)
    .set_file_name(name)
    .add_filter("JSON", &["json"])
    .save_file(move |path| {
      let Some(Ok(path)) = path.map(|path| path.into_path()) else {
        return;
      };
      if let Err(error) = fs::write(path, contents) {
        dialog
          .message(error.to_string())
          .title("Couldn't save the file")
          .kind(MessageDialogKind::Error)
          .show(|_| {});
      }
    });
}

// Async so that waiting for the dialog doesn't block the window.
#[tauri::command]
pub async fn open_file(window: Window) -> Result<Option<String>, String> {
  let picked = window
    .dialog()
    .file()
    .set_parent(&window)
    .add_filter("JSON", &["json"])
    .blocking_pick_file();
  let Some(path) = picked else {
    return Ok(None);
  };
  let path = path.into_path().map_err(|error| error.to_string())?;
  let bytes = fs::read(path).map_err(|error| error.to_string())?;
  Ok(Some(String::from_utf8_lossy(&bytes).into_owned()))
}
