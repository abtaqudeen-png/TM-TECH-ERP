// منع ظهور نافذة طرفية إضافية على Windows في نسخة الإنتاج
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tm_tech_erp_lib::run()
}
