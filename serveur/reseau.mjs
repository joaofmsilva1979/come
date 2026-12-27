// Une box IPv6 reçoit des milliards d'adresses : on compte par réseau /64. En IPv4, par adresse.
export function reseau(ip) {
  if (!ip) return 'inconnue';
  const v4 = ip.match(/^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i); if (v4) return v4[1];
  const [a, b] = ip.toLowerCase().split('%')[0].split('::'), g = a ? a.split(':') : [], d = b ? b.split(':') : [];
  const tout = b === undefined ? g : [...g, ...Array(Math.max(0, 8 - g.length - d.length)).fill('0'), ...d];
  return tout.slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':') + '::/64';
}
