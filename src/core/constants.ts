// Just a central file to edit constant variables across updates.
// I don't recommend changing this unless you know what you are doing.

export const version = '2.1.0';
export const ClarionAPI = 'https://api.clarioncorp.net';
export const OdyAPI = 'https://prometheus-proxy.odysseyinteractive.gg/api';
export const AiMiAPI = 'https://api.aimis.app';
// export const AiMiAPI = 'http://localhost:12240';
// export const AiMiAPI = 'https://staging.aimis.app'; // oh wow another one
export const StatusUrl = 'https://status.blals.com';
export const LocalWebServer = 'http://127.0.0.1:47822'; // app now hosts a local webserver for stuff like Overlay

// Proton Paths (Linux)
export const proton_root = '.steam/steam/steamapps/compatdata/1869590/pfx/drive_c/'; // prefix
export const proton_temp = `${proton_root}/users/steamuser/AppData/Local/Temp/`;

// CrossOver Paths (MacOS)
export const crossover_root = 'Library/Application Support/CrossOver/Bottles/Omega Strikers/drive_c';
export const crossover_temp = `${crossover_root}/users/crossover/AppData/Local/Temp`

// Default game install locations, used to auto-detect the game dir without prompting the user.
export const windows_default_gamedir = 'C:/Program Files (x86)/Steam/steamapps/common/OmegaStrikers';
export const linux_default_gamedir = '.steam/steam/steamapps/common/OmegaStrikers';
export const mac_default_gamedir = `${crossover_root}/Program Files (x86)/Steam/steamapps/common/OmegaStrikers`;

// Identity Path Suffix (after user home folder)
export const windows_identity = 'AppData/Local/OmegaStrikers/identity.json';
export const linux_identity = `${proton_root}/users/steamuser/AppData/Local/OmegaStrikers/identity.json`;
export const mac_identity = `${crossover_root}/users/crossover/AppData/Local/OmegaStrikers/identity.json`;

// Log File Path (after user home folder)
export const windows_log = 'AppData/Local/OmegaStrikers/Saved/Logs/OmegaStrikers.log';
export const linux_log = `${proton_root}/users/steamuser/AppData/Local/OmegaStrikers/Saved/Logs/OmegaStrikers.log`;
export const mac_log = `${crossover_root}/users/crossover/AppData/Local/OmegaStrikers/Saved/Logs/OmegaStrikers.log`;

// Steam launch option needed on Linux/Proton so UE4SS's dwmapi.dll proxy actually gets loaded
export const linux_launch_options = 'WINEDLLOVERRIDES="dwmapi=n,b" %command%';

// Just an easy way to switch database file amongst other things.
export const dev_mode = false;