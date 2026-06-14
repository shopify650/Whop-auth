export interface WhopProduct {
  id: string
  name: string
  price: number
  currency: string
  interval: "monthly" | "yearly" | "one_time"
  trialDays: number | null
  features: string[]
  isActive: boolean
  whopPlanId: string
}
