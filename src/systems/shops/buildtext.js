// Friendly words for Oswin's workbench: why something has to wait, and what each tool level does.
export const TOOLS = [
  { id: 'sickle', name: 'Sickle', job: 'For snipping down long grass and tangly brambles', gain: ['', 'It now cuts three squares in one go.', 'It now cuts a big square of nine at once.', 'It clears a whole little meadow in one swing.'] },
  { id: 'hammer', name: 'Hammer', job: 'For tapping stones into little pieces', gain: ['', 'It can break big boulders, and you may find ore inside.', 'It can knock down old, broken walls.', 'Stones take one look at it and give up.'] },
  { id: 'axe', name: 'Axe', job: 'For chopping up branches and logs', gain: ['', 'It can split stumps and fallen trees into hardwood.', 'It can chop right through giant roots.', 'One little tap makes tidy logs, all neatly stacked.'] },
  { id: 'hoe', name: 'Hoe', job: 'For turning the soil, ready for planting', gain: ['', 'It digs three squares in a row.', 'It digs a big square of nine at once.', 'It digs twenty-five squares in one go.'] },
  { id: 'can', name: 'Watering can', job: 'For giving your thirsty crops a drink', gain: ['', 'It waters three squares in a row.', 'It waters a big square of nine at once.', 'It waters twenty-five squares in one long pour.'] },
];
export const LEVELS = [
  { name: 'Old', col: '#b08a5e', reach: 'one tile' },
  { name: 'Copper', col: '#d98650', reach: 'three in a line', cost: 250, mats: { ore: 5 } },
  { name: 'Silver', col: '#aebccb', reach: 'three by three', cost: 900, mats: { ore: 10, crystal: 1 } },
  { name: 'Starlight', col: '#8f8fe0', reach: 'five by five', cost: 2500, mats: { crystal: 5 } },
];
