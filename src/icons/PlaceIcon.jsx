import { tileUrl } from './places.js';
import { gameById } from '../config/games.js';
import { SHOPS } from '../config/shops.js';

const colorOf = (id) => gameById(id)?.color || SHOPS.find((s) => s.id === id)?.color || '#b07cff';

// The tile picture for a game or shop.
export default function PlaceIcon({ id, size = 40, style }) {
  return <img src={tileUrl(id, colorOf(id), size * 2)} width={size} height={size} alt="" draggable="false" style={{ display: 'block', flex: 'none', ...style }} />;
}

export { colorOf };
