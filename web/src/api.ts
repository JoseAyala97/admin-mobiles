import type { PhoneInput, PhonePage } from './types'
const base = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1'
export async function listPhones(search = '', status = ''): Promise<PhonePage> {
  const params = new URLSearchParams({search,status}); const response = await fetch(`${base}/phones?${params}`); return parse(response)
}
export async function createPhone(input: PhoneInput) { const response=await fetch(`${base}/phones`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});return parse(response) }
export async function removePhone(id:string){const response=await fetch(`${base}/phones/${id}`,{method:'DELETE'});if(!response.ok)await parse(response)}
async function parse(response:Response){const data=await response.json();if(!response.ok)throw new Error(data.detail??'No se pudo completar la solicitud');return data}

