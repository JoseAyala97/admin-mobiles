import type { DashboardData, Phone, PhoneInput, PhonePage } from './types'

const base = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1'

export async function listPhones(search = '', status = ''): Promise<PhonePage> {
  const params = new URLSearchParams({ search, status })
  return parse(await fetch(`${base}/phones?${params}`))
}

export async function createPhone(input: PhoneInput): Promise<Phone> {
  return parse(await fetch(`${base}/phones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }))
}

export async function withdrawPhone(id: string, reason: string): Promise<Phone> {
  return parse(await fetch(`${base}/phones/${id}/withdraw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  }))
}

export async function getDashboard(): Promise<DashboardData> {
  return parse(await fetch(`${base}/dashboard`))
}

async function parse<T>(response: Response): Promise<T> {
  const data = await response.json()
  if (!response.ok) throw new Error(data.detail ?? 'No se pudo completar la solicitud')
  return data
}
