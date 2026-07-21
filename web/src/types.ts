export type PhoneStatus = 'available' | 'withdrawn'

export interface Phone {
  id: string
  brand: string
  model: string
  imei: string
  color: string
  storageGb: number
  purchasePrice: number
  salePrice: number
  status: PhoneStatus
  notes: string
  createdAt: string
  updatedAt: string
}

export type PhoneInput = Omit<Phone, 'id' | 'status' | 'createdAt' | 'updatedAt'>
export interface PhonePage { items: Phone[]; total: number; page: number; pageSize: number }
export interface DashboardSummary { total: number; available: number; withdrawn: number; inventoryValue: number }
export interface BrandDistribution { brand: string; count: number; percentage: number }
export interface InventoryMovement {
  id: string
  type: 'income' | 'outcome'
  phoneId: string
  phone: string
  imei: string
  reference: string
  occurredAt: string
}
export interface DashboardData {
  summary: DashboardSummary
  brandDistribution: BrandDistribution[]
  recentMovements: InventoryMovement[]
  updatedAt: string
}
