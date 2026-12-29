// Every string the player reads, except customer speech, which is in data/customers.json.

export const strings = {
  share: {
    title: 'Pixel Barista: Night Shift',
    score: (happy, customers, tips) => `${happy}/${customers} happy · $${tips} tips`,
  },
};
