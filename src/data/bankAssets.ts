interface BankCardAsset {
  id: string;
  label: string;
  path: string;
  logoPath: string;
  aliases: string[];
}

export const BANK_CARD_ASSETS: BankCardAsset[] = [
  { id: 'bdo', label: 'BDO', path: '/cards/bdo.png', logoPath: '/cards/bdologo.png', aliases: ['bdo', 'bdounibank'] },
  { id: 'bpi', label: 'BPI', path: '/cards/bpi.png', logoPath: '/cards/bpilogo.png', aliases: ['bpi', 'bankofthephilippineislands'] },
  { id: 'chinabank', label: 'China Bank', path: '/cards/chinabank.png', logoPath: '/cards/chinabanklogo.png', aliases: ['chinabank', 'chinabankingcorporation'] },
  { id: 'eastwest', label: 'EastWest', path: '/cards/eastwest.png', logoPath: '/cards/eastwestlogo.png', aliases: ['eastwest', 'eastwestbank'] },
  { id: 'gcash', label: 'GCash', path: '/cards/gcash.png', logoPath: '/cards/gcashlogo.png', aliases: ['gcash'] },
  { id: 'gotyme', label: 'GoTyme', path: '/cards/gotyme.png', logoPath: '/cards/gotymelogo.png', aliases: ['gotyme', 'gotymebank'] },
  { id: 'landbank', label: 'Landbank', path: '/cards/landbank.png', logoPath: '/cards/landbanklogo.png', aliases: ['landbank', 'landbankofthephilippines'] },
  { id: 'maribank', label: 'MariBank', path: '/cards/maribank.png', logoPath: '/cards/maribanklogo.png', aliases: ['maribank'] },
  { id: 'maya', label: 'Maya', path: '/cards/maya.png', logoPath: '/cards/mayalogo.png', aliases: ['maya'] },
  { id: 'metrobank', label: 'Metrobank', path: '/cards/metrobank.png', logoPath: '/cards/metrobanklogo.png', aliases: ['metrobank', 'metropolitanbankandtrust'] },
  { id: 'paypal', label: 'PayPal', path: '/cards/paypal.png', logoPath: '/cards/paypallogo.png', aliases: ['paypal'] },
  { id: 'pnb', label: 'PNB', path: '/cards/pnb.png', logoPath: '/cards/pnblogo.png', aliases: ['pnb', 'philippinenationalbank'] },
  { id: 'rcbc', label: 'RCBC', path: '/cards/rcbc.png', logoPath: '/cards/rcbclogo.png', aliases: ['rcbc', 'rizalcommercialbankingcorporation'] },
  { id: 'securitybank', label: 'Security Bank', path: '/cards/securitybank.png', logoPath: '/cards/securitybanklogo.png', aliases: ['securitybank'] },
  { id: 'unionbank', label: 'UnionBank', path: '/cards/unionbank.png', logoPath: '/cards/unionbanklogo.png', aliases: ['unionbank'] },
];

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const findBankAsset = (id: string, name: string) => {
  const keys = [id, name].map(normalize).filter(Boolean);
  return BANK_CARD_ASSETS.find(asset =>
    keys.some(key => asset.aliases.some(alias => key === alias || key.includes(alias))),
  );
};

export const getBankCardImageUrl = (id: string, name: string) =>
  findBankAsset(id, name)?.path;

export const getBankLogoImageUrl = (id: string, name: string) =>
  findBankAsset(id, name)?.logoPath;
