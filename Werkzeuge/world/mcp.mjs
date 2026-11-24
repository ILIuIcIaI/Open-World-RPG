// Bindet die Hilfsmodule des rpgmaker-mv-MCP ein (Autotile-Formen, PNG, Karten-Rendern).
import { pathToFileURL } from 'url';
const BASE = 'C:/Claude/RPG-Maker-MCP/rpgmaker-mv-mcp/dist/';
const imp = f => import(pathToFileURL(BASE + f).href);
export const tiles = await imp('tiles.js');
export const png = await imp('png.js');
export const render = await imp('render.js');
