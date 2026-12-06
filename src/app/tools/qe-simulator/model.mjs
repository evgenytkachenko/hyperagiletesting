export const VERSION = '1.0.0';
export const ORG = Object.freeze({
  id: 'alder-quay.qe-investment',
  version: 1,
  name: 'Alder Quay',
  capacity: 24,
  periods: 4,
  startingBacklog: 36,
  arrivals: 12,
  manualChecks: 10,
});
export const INITIATIVES = Object.freeze([
  { id: 'enablement', name: 'Test enablement', detail: 'Coaching and reusable checks; starts paying off two months later.' },
  { id: 'maintenance', name: 'Automation maintenance', detail: 'Stabilize the suite; lowers recurring manual work from next month.' },
  { id: 'risk', name: 'Risk-based validation', detail: 'Review high-risk changes; prevents modeled rework in the current month.' },
  { id: 'delivery', name: 'Delivery improvements', detail: 'Improve deployment and rollback; adds capacity from next month.' },
].map(Object.freeze));
export const PRESETS = Object.freeze({
  baseline: Object.freeze({ enablement: 0, maintenance: 0, risk: 0, delivery: 0 }),
  nearTerm: Object.freeze({ enablement: 0, maintenance: 2, risk: 5, delivery: 1 }),
  build: Object.freeze({ enablement: 5, maintenance: 4, risk: 2, delivery: 3 }),
});
const PROFILE_IDS = new Set(['steady', 'spike']);
export const PROFILES = Object.freeze({
  steady: 'Steady demand · 12 new items/month',
  spike: 'Demand spike · 20 in months 2 and 3',
});
export function committed(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) ||
    Object.keys(plan).length !== INITIATIVES.length ||
    INITIATIVES.some(({id}) => !Object.hasOwn(plan,id) || !Number.isInteger(plan[id]) || plan[id] < 0 || plan[id] > ORG.capacity)) {
    throw new TypeError('Enter whole, nonnegative days for each initiative.');
  }
  return INITIATIVES.reduce((total,{id}) => total + plan[id],0);
}
export function simulate(plan, profile = 'steady') {
  if (!PROFILE_IDS.has(profile)) throw new RangeError('Unknown demand assumption.');
  const investment = committed(plan);
  if (investment > ORG.capacity) throw new RangeError('Investments exceed the fixed capacity.');
  let backlog = ORG.startingBacklog;
  return Array.from({length: ORG.periods}, (_, index) => {
    const month = index + 1;
    const demand = ORG.arrivals + (profile === 'spike' && (month === 2 || month === 3) ? 8 : 0);
    const enablementDays = Math.min(6, Math.floor(Math.max(0,month-2)*plan.enablement/2));
    const maintenanceDays = Math.min(6, Math.floor((month-1)*plan.maintenance/2));
    const deliveryDays = Math.min(5, Math.floor((month-1)*plan.delivery/2));
    const prevention = Math.min(5,plan.risk);
    const rework = 6 - prevention;
    const reviewNeeded = Math.max(2,ORG.manualChecks - enablementDays - maintenanceDays);
    const usableDays = ORG.capacity - investment + deliveryDays;
    const review = Math.min(reviewNeeded, usableDays);
    const reviewShortfall = reviewNeeded - review;
    const available = usableDays - review;
    const ready = backlog + demand + rework;
    const completed = Math.min(ready, available);
    const startBacklog = backlog;
    backlog = ready - completed;
    return { month, startBacklog, demand, investment, reviewNeeded, review, reviewShortfall, prevention, rework, enablementDays, maintenanceDays, deliveryDays, available, completed, backlog };
  });
}
export function compare(a, b, profile = 'steady') {
  const summarize = (plan) => {
    const months = simulate(plan, profile);
    return {
      plan: Object.fromEntries(INITIATIVES.map(({id}) => [id,plan[id]])),
      months,
      totalCompleted: months.reduce((sum,m) => sum+m.completed,0),
      totalRework: months.reduce((sum,m) => sum+m.rework,0),
      totalReviewShortfall: months.reduce((sum,m) => sum+m.reviewShortfall,0),
      endBacklog: months.at(-1).backlog,
    };
  };
  return {
    kind:'simulated-qe-investment-comparison',
    engineVersion:VERSION,
    scenario:{id:ORG.id,version:ORG.version},
    demand:profile,
    strategies:{a:summarize(a),b:summarize(b)},
  };
}
