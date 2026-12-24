mod files;
#[cfg(target_os = "macos")]
mod mac;

use tauri_plugin_window_state::StateFlags;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let builder = tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(
      tauri_plugin_window_state::Builder::default()
        .with_state_flags(
          StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED | StateFlags::FULLSCREEN,
        )
        .with_denylist(&["settings"])
        .build(),
    )
    .invoke_handler(tauri::generate_handler![files::open_file, files::save_file])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    });

  #[cfg(target_os = "macos")]
  let builder = builder
    .menu(mac::menu)
    .on_menu_event(mac::on_menu_event)
    .on_window_event(mac::on_window_event);

  builder
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
