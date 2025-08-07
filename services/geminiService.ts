import { GameEvent } from '../types';


// --- Event pools ---
const commonEvents: GameEvent[] = [
    { title: "Found a $20 Bill", description: "You found a crisp $20 bill on the sidewalk. Net gain of 20 credits.", type: 'win', outcome: { flat: 20, multiplier: 1, percentage: 0, effect: 'none' }, wheelSegmentId: 'win_flat_small' },
    { title: "Stock Dividend", description: "A stock you forgot you owned paid a small dividend.", type: 'win', outcome: { multiplier: 1.5, flat: 0, percentage: 0, effect: 'none' }, wheelSegmentId: 'win_x1_5' },
    { title: "Vending Machine Error", description: "The vending machine gave you your snack and your money back. Your bet is lost.", type: 'loss', outcome: { multiplier: 0, flat: 0, percentage: 0, effect: 'none' }, wheelSegmentId: 'loss' },
    { title: "Bad Investment Tip", description: "You listened to a 'guru' online. Bad move. Your bet is lost.", type: 'loss', outcome: { multiplier: 0, flat: 0, percentage: 0, effect: 'none' }, wheelSegmentId: 'loss' },
    { title: "Speeding Ticket", description: "You were caught speeding. Ouch. You are fined 150 credits.", type: 'loss', outcome: { flat: -150, multiplier: 1, percentage: 0, effect: 'none' }, wheelSegmentId: 'loss' },
];

const uncommonEvents: GameEvent[] = [
    { title: "Won a Scratch-Off", description: "Your scratch-off ticket was a winner!", type: 'win', outcome: { multiplier: 2.5, flat: 0, percentage: 0, effect: 'none' }, wheelSegmentId: 'win_x2' },
    { title: "Generous Donation", description: "A mysterious benefactor gives you 1000 credits.", type: 'win', outcome: { flat: 1000, multiplier: 1, percentage: 0, effect: 'none' }, wheelSegmentId: 'win_flat_small' },
];

const rareEvents: GameEvent[] = [
    { title: "Cryptocurrency 'Dip'", description: "Your 'promising' crypto coin plummeted. Lost 50% of your credits!", type: 'disaster', outcome: { percentage: -0.5, multiplier: 1, flat: 0, effect: 'none' }, wheelSegmentId: 'disaster_percent' },
    { title: "Ponzi Scheme Discovery", description: "That 'investment opportunity' was too good to be true. You lose 5000 credits.", type: 'disaster', outcome: { flat: -5000, multiplier: 1, percentage: 0, effect: 'none' }, wheelSegmentId: 'disaster_flat' },
    { title: "Lottery Jackpot!", description: "You hit the jackpot! You're ridiculously rich now.", type: 'jackpot', outcome: { multiplier: 20, flat: 0, percentage: 0, effect: 'none' }, wheelSegmentId: 'jackpot' },
    { title: "Antique Find", description: "That old painting in your attic was worth a fortune!", type: 'jackpot', outcome: { flat: 10000, multiplier: 1, percentage: 0, effect: 'none' }, wheelSegmentId: 'jackpot' },
    { title: "Market Correction", description: "For the next 3 turns, wins are losses and losses are wins. Good luck.", type: 'special', outcome: { effect: 'market_reversal_3', multiplier: 1, flat: 0, percentage: 0 }, wheelSegmentId: 'special' },
];

// --- Weighted random event selection ---
function getWeightedRandomEvent(): GameEvent {
    const rand = Math.random();
    if (rand < 0.7) {
        // 70% chance
        return commonEvents[Math.floor(Math.random() * commonEvents.length)];
    } else if (rand < 0.95) {
        // 25% chance
        return uncommonEvents[Math.floor(Math.random() * uncommonEvents.length)];
    } else {
        // 5% chance
        return rareEvents[Math.floor(Math.random() * rareEvents.length)];
    }
}

// --- Main exported function ---
export const generateGameEvent = async (
    _currentCredits: number,
    _currentBet: number
): Promise<GameEvent> => {
    // Always return a weighted random event for every spin
    return Promise.resolve(getWeightedRandomEvent());
};

// --- No deck logic needed ---
export const reinitializeDeck = () => {/* No-op for compatibility */};