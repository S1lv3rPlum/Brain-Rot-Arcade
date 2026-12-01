// Ring 1 shops, clockwise from the top. status: 'soon' = built but not open
// yet, 'construction' = construction site, 'open' = open.
export const SHOPS = [
  { id: 'prize-booth', name: 'Prize Booth', sells: 'Outfits and sets', color: '#ff5c8a', status: 'open' },
  { id: 'home-shop', name: 'Home Shop', sells: 'Furniture and house styles', color: '#3cbf8a', status: 'soon' },
  { id: 'pet-shop', name: 'Pet Shop', sells: 'Pets and Brain Rot Buddies', color: '#ff9f43', status: 'soon' },
  { id: 'toy-box', name: 'Toy Box', sells: 'Throwables and props', color: '#4f8bff', status: 'soon' },
  { id: 'garage', name: 'Garage', sells: 'Mounts', color: '#8a8aa0', status: 'construction' },
  { id: 'hall-of-fame', name: 'Hall of Fame', sells: 'Leaderboards, champions, and trophies', color: '#ffcc33', status: 'open' },
  { id: 'event-stage', name: 'Event Stage', sells: 'Dance parties and events', color: '#b07cff', status: 'open' },
];
