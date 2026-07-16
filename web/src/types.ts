export type PhoneStatus = 'available' | 'reserved' | 'sold' | 'repair'
export interface Phone { id:string; brand:string; model:string; imei:string; color:string; storageGb:number; purchasePrice:number; salePrice:number; status:PhoneStatus; notes:string; createdAt:string; updatedAt:string }
export type PhoneInput = Omit<Phone, 'id'|'createdAt'|'updatedAt'>
export interface PhonePage { items:Phone[]; total:number; page:number; pageSize:number }

