local Module = {}

local function WriteStartupTimestamp(ModName, FILE)
  local body = string.format('{"timestamp": %d}\n', os.time())

  local f = io.open(FILE, "w")
  if not f then print(string.format("[%s] Failed to write startup file\n", ModName)) return end
  f:write(body)
  f:close()
end

function Module.Init(ModName, OUT_DIR)
  local FILE = OUT_DIR .. "\\startup.json"
  print(string.format("[%s] Writing startup notification to: %s\n", ModName, FILE))

  local ok, err = pcall(WriteStartupTimestamp, ModName, FILE)
  if not ok then print(string.format("[%s] Startup write error: %s\n", ModName, tostring(err))) end
end

return Module
