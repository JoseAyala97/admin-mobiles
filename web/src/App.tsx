import { FormEvent, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowDownToLine, ArrowUpFromLine, Box, Check, CircleDollarSign, Clock3,
  Menu, Plus, Search, Smartphone, X,
} from 'lucide-react'
import { createPhone, getDashboard, listPhones, withdrawPhone } from './api'
import type { DashboardData, InventoryMovement, Phone, PhoneInput } from './types'

const empty: PhoneInput = {
  brand: '', model: '', imei: '', color: '', storageGb: 128,
  purchasePrice: 0, salePrice: 0, notes: '',
}
const money = (value: number) => new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0,
}).format(value)

export function App() {
  const [phones, setPhones] = useState<Phone[]>([])
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('available')
  const [createOpen, setCreateOpen] = useState(false)
  const [withdrawing, setWithdrawing] = useState<Phone | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [page, summary] = await Promise.all([listPhones(search, status), getDashboard()])
      setPhones(page.items)
      setDashboard(summary)
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar el inventario')
    } finally {
      setLoading(false)
    }
  }, [search, status])

  useEffect(() => {
    const id = setTimeout(load, 250)
    return () => clearTimeout(id)
  }, [load])

  return <div className="app-shell">
    <Sidebar open={sidebarOpen} close={() => setSidebarOpen(false)} />
    <main className="dashboard">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú"><Menu /></button>
        <div className="title-row"><h1>Inventario de celulares</h1></div>
        <div className="updated"><Clock3 /> {dashboard ? `Actualizado ${new Date(dashboard.updatedAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}` : 'Sin conexión'} <span /></div>
      </header>

      <section className="action-row">
        <label className="global-search"><Search /><input aria-label="Buscar" placeholder="Buscar por marca, modelo o IMEI" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="header-actions"><button className="primary" onClick={() => setCreateOpen(true)}><Plus /> Registrar ingreso</button></div>
      </section>

      <section className="kpi-grid">
        <Kpi icon={<Smartphone />} tone="purple" label="Equipos registrados" value={dashboard?.summary.total ?? '—'} />
        <Kpi icon={<Check />} tone="green" label="En inventario" value={dashboard?.summary.available ?? '—'} />
        <Kpi icon={<ArrowUpFromLine />} tone="orange" label="Retirados" value={dashboard?.summary.withdrawn ?? '—'} />
        <Kpi icon={<CircleDollarSign />} tone="green" label="Valor del inventario" value={dashboard ? money(dashboard.summary.inventoryValue) : '—'} />
      </section>

      <section className="content-grid" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <div className="filters">
            <select aria-label="Filtrar por estado" value={status} onChange={event => setStatus(event.target.value)}>
              <option value="available">En inventario</option>
              <option value="withdrawn">Retirados</option>
              <option value="">Todos</option>
            </select>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          <InventoryTable phones={phones} loading={loading} withdraw={setWithdrawing} />
        </div>
        <MovementTable movements={dashboard?.recentMovements ?? []} loading={loading} />
      </section>
    </main>
    {createOpen && <PhoneForm close={() => setCreateOpen(false)} saved={async () => { setCreateOpen(false); await load() }} />}
    {withdrawing && <WithdrawalForm phone={withdrawing} close={() => setWithdrawing(null)} saved={async () => { setWithdrawing(null); await load() }} />}
  </div>
}

function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  return <><aside className={`sidebar ${open ? 'open' : ''}`}>
    <div className="logo"><span><Smartphone /></span><strong>MobInventory</strong><button onClick={close} aria-label="Cerrar menú"><X /></button></div>
    <nav><a className="active" href="#inventory"><Box />Inventario</a><a href="#movements"><ArrowDownToLine />Movimientos</a></nav>
  </aside>{open && <button className="sidebar-scrim" onClick={close} aria-label="Cerrar menú" />}</>
}

function Kpi({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: string | number }) {
  return <article className="kpi"><span className={`kpi-icon ${tone}`}>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></article>
}

function InventoryTable({ phones, loading, withdraw }: { phones: Phone[]; loading: boolean; withdraw: (phone: Phone) => void }) {
  return <article className="panel table-panel" id="inventory"><h2>Equipos</h2><div className="table-scroll"><table><thead><tr><th>Equipo</th><th>IMEI</th><th>Color</th><th>Capacidad</th><th>Precio compra</th><th>Estado</th><th /></tr></thead><tbody>
    {loading && phones.length === 0 ? <tr><td colSpan={7}>Cargando inventario…</td></tr> : phones.length === 0 ? <tr><td colSpan={7}>No hay equipos para este filtro.</td></tr> : phones.map(phone => <tr key={phone.id}><td><strong>{phone.brand} {phone.model}</strong></td><td>{phone.imei}</td><td>{phone.color || '—'}</td><td>{phone.storageGb} GB</td><td>{money(phone.purchasePrice)}</td><td><span className={`status-pill ${phone.status === 'withdrawn' ? 'withdrawn' : ''}`}>{phone.status === 'available' ? 'En inventario' : 'Retirado'}</span></td><td>{phone.status === 'available' && <button className="outline-purple" onClick={() => withdraw(phone)}>Retirar</button>}</td></tr>)}
  </tbody></table></div></article>
}

function MovementTable({ movements, loading }: { movements: InventoryMovement[]; loading: boolean }) {
  return <article className="panel table-panel" id="movements"><h2>Últimos movimientos</h2><div className="table-scroll"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Equipo</th><th>IMEI</th><th>Referencia</th></tr></thead><tbody>
    {loading && movements.length === 0 ? <tr><td colSpan={5}>Cargando movimientos…</td></tr> : movements.length === 0 ? <tr><td colSpan={5}>Aún no hay movimientos.</td></tr> : movements.map(movement => <tr key={movement.id}><td>{new Date(movement.occurredAt).toLocaleString('es-CO')}</td><td><span className={`movement ${movement.type === 'income' ? 'm0' : 'm1'}`}>{movement.type === 'income' ? <ArrowDownToLine /> : <ArrowUpFromLine />}{movement.type === 'income' ? 'Ingreso' : 'Retiro'}</span></td><td><strong>{movement.phone}</strong></td><td>{movement.imei}</td><td>{movement.reference || '—'}</td></tr>)}
  </tbody></table></div></article>
}

function PhoneForm({ close, saved }: { close: () => void; saved: () => Promise<void> }) {
  const [form, setForm] = useState(empty)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (key: keyof PhoneInput, value: string | number) => setForm(current => ({ ...current, [key]: value }))
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try { await createPhone(form); await saved() } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo registrar el ingreso') } finally { setBusy(false) }
  }
  return <Modal eyebrow="NUEVO INGRESO" title="Registrar celular" close={close}><form onSubmit={submit}><div className="form-grid">
    <Field label="Marca" value={form.brand} set={value => set('brand', value)} required /><Field label="Modelo" value={form.model} set={value => set('model', value)} required />
    <Field label="IMEI (15 dígitos)" value={form.imei} set={value => set('imei', value)} pattern="[0-9]{15}" required /><Field label="Color" value={form.color} set={value => set('color', value)} />
    <Field label="Capacidad (GB)" type="number" value={form.storageGb} set={value => set('storageGb', Number(value))} required /><Field label="Precio de compra" type="number" value={form.purchasePrice} set={value => set('purchasePrice', Number(value))} />
    <Field label="Precio de venta" type="number" value={form.salePrice} set={value => set('salePrice', Number(value))} /><Field label="Notas" value={form.notes} set={value => set('notes', value)} />
  </div>{error && <div className="error">{error}</div>}<FormActions busy={busy} close={close} label="Registrar ingreso" /></form></Modal>
}

function WithdrawalForm({ phone, close, saved }: { phone: Phone; close: () => void; saved: () => Promise<void> }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try { await withdrawPhone(phone.id, reason); await saved() } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo retirar el celular') } finally { setBusy(false) }
  }
  return <Modal eyebrow="RETIRO DE INVENTARIO" title={`${phone.brand} ${phone.model}`} close={close}><form onSubmit={submit}><p>IMEI: <strong>{phone.imei}</strong></p><div className="form-grid"><Field label="Motivo o referencia (opcional)" value={reason} set={setReason} /></div>{error && <div className="error">{error}</div>}<FormActions busy={busy} close={close} label="Confirmar retiro" /></form></Modal>
}

function Modal({ eyebrow, title, close, children }: { eyebrow: string; title: string; close: () => void; children: ReactNode }) {
  return <div className="backdrop" onMouseDown={event => event.target === event.currentTarget && close()}><section className="modal" role="dialog" aria-modal="true"><div className="modal-head"><div><p>{eyebrow}</p><h2>{title}</h2></div><button className="icon-button" onClick={close} aria-label="Cerrar"><X /></button></div>{children}</section></div>
}

function FormActions({ busy, close, label }: { busy: boolean; close: () => void; label: string }) {
  return <div className="form-actions"><button type="button" onClick={close}>Cancelar</button><button type="submit" className="primary" disabled={busy}>{busy ? 'Guardando…' : label}</button></div>
}

function Field({ label, value, set, type = 'text', ...rest }: { label: string; value: string | number; set: (value: string) => void; type?: string; required?: boolean; pattern?: string }) {
  return <label>{label}<input type={type} value={value} onChange={event => set(event.target.value)} {...rest} /></label>
}
