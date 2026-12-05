// evita a janela de consola no Windows
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    mahjong_mesa_lib::run()
}
