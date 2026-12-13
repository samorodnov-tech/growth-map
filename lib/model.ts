import { z } from "zod";
export const schema = z
  .strictObject({
    goal: z.int().min(1).max(10000000000000),
    traffic: z.int().min(1).max(1000000),
    leads: z.int().min(0).max(1000000),
    sales: z.int().min(0).max(1000000),
    ticket: z.int().min(1).max(10000000),
    margin: z.int().min(1).max(100),
    budget: z.int().min(0).max(100000000),
    seo: z.int().min(0).max(100),
    site: z.int().min(0).max(100),
    team: z.int().min(0).max(100),
  })
  .refine((d) => d.sales <= d.leads && d.leads <= d.traffic);
export type Model = z.infer<typeof schema>;
export const examples: Model[] = [
  {
    goal: 3000000,
    traffic: 12000,
    leads: 300,
    sales: 60,
    ticket: 30000,
    margin: 45,
    budget: 180000,
    seo: 20,
    site: 25,
    team: 10,
  },
  {
    goal: 4500000,
    traffic: 4500,
    leads: 90,
    sales: 9,
    ticket: 320000,
    margin: 32,
    budget: 350000,
    seo: 15,
    site: 40,
    team: 20,
  },
  {
    goal: 4000000,
    traffic: 34000,
    leads: 1020,
    sales: 510,
    ticket: 5700,
    margin: 28,
    budget: 120000,
    seo: 25,
    site: 15,
    team: 8,
  },
];
export function calculate(d: Model) {
  const cr = d.leads / d.traffic,
    close = d.leads ? d.sales / d.leads : 0;
  const nextCr = Math.min(1, cr * (1 + d.site / 100)),
    nextClose = Math.min(1, close * (1 + d.team / 100));
  const traffic = Math.round((d.traffic * (100 + d.seo)) / 100);
  const leads = Math.round(traffic * nextCr),
    sales = Math.round(leads * nextClose);
  const before = d.sales * d.ticket,
    after = sales * d.ticket,
    delta = after - before;
  const gain = Math.round((delta * d.margin) / 100) - d.budget;
  const needed = Math.ceil((d.budget * 100) / (d.ticket * d.margin));
  return {
    traffic,
    leads,
    sales,
    before,
    after,
    delta,
    gain,
    needed,
    cr,
    close,
    nextCr,
    nextClose,
  };
}
export const report = z.strictObject({
  model: schema,
  sector: z.int().min(0).max(3),
});
export type Snapshot = z.infer<typeof report> & { date: string };

export function target(d: Model) {
  const sales = Math.ceil(d.goal / d.ticket);
  const leads = d.sales ? Math.ceil((sales * d.leads) / d.sales) : null;
  return { sales, leads, cr: leads === null ? null : leads / d.traffic };
}
