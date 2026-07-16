import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle, ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, BarChart3,
  Bookmark, Box, Building2, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleDollarSign, Clock3, Download, Filter, LayoutDashboard, Menu,
  Plus, Search, Settings, ShoppingCart, Smartphone, Tag, Trash2, Truck, X,
} from 'lucide-react'
import { createPhone, listPhones, removePhone } from './api'
import type { Phone, PhoneInput, PhoneStatus } from './types'

const labels: Record<PhoneStatus, string> = { available: 'Disponible', reserved: 'Reservado', sold: 'Vendido', repair: 'En reparación' }
const empty: PhoneInput = { brand: '', model: '', imei: '', color: '', storageGb: 128, purchasePrice: 0, salePrice: 0, status: 'available', notes: '' }

const demoPhones: Phone[] = [
  { id: '1', brand: 'Apple', model: 'iPhone 15', imei: '356789012345678', color: 'Negro', storageGb: 128, purchasePrice: 2700000, salePrice: 3299000, status: 'available', notes: '', createdAt: '2024-05-31T10:15:00', updatedAt: '' },
  { id: '2', brand: 'Samsung', model: 'S23', imei: '351234567890123', color: 'Negro', storageGb: 256, purchasePrice: 2300000, salePrice: 2899000, status: 'sold', notes: '', createdAt: '2024-05-31T09:42:00', updatedAt: '' },
  { id: '3', brand: 'Xiaomi', model: '13T Pro', imei: '864512345678901', color: 'Azul', storageGb: 256, purchasePrice: 1700000, salePrice: 2199000, status: 'repair', notes: '', createdAt: '2024-05-30T16:30:00', updatedAt: '' },
  { id: '4', brand: 'Apple', model: 'iPhone 14', imei: '354678901234567', color: 'Morado', storageGb: 128, purchasePrice: 2300000, salePrice: 2799000, status: 'reserved', notes: '', createdAt: '2024-05-30T14:05:00', updatedAt: '' },
  { id: '5', brand: 'Motorola', model: 'Edge 40', imei: '358901234567890', color: 'Verde', storageGb: 256, purchasePrice: 1300000, salePrice: 1699000, status: 'available', notes: '', createdAt: '2024-05-30T11:20:00', updatedAt: '' },
  { id: '6', brand: 'Apple', model: 'iPhone 13', imei: '353123456789012', color: 'Azul', storageGb: 128, purchasePrice: 1900000, salePrice: 2399000, status: 'sold', notes: '', createdAt: '2024-05-29T17:18:00', updatedAt: '' },
  { id: '7', brand: 'Samsung', model: 'A54', imei: '352345678901234', color: 'Negro', storageGb: 128, purchasePrice: 1050000, salePrice: 1399000, status: 'available', notes: '', createdAt: '2024-05-29T15:32:00', updatedAt: '' },
  { id: '8', brand: 'Xiaomi', model: 'Redmi Note 12', imei: '865432109876543', color: 'Negro', storageGb: 128, purchasePrice: 650000, salePrice: 899000, status: 'reserved', notes: '', createdAt: '2024-05-29T10:08:00', updatedAt: '' },
]

const nav = [
  ['Resumen', LayoutDashboard], ['Inventario', Box], ['Movimientos', ArrowLeftRight], ['Compras', ShoppingCart],
  ['Ventas', Tag], ['Proveedores', Truck], ['Sucursales', Building2], ['Reportes', BarChart3],
] as const

export function App() {
  const [phones, setPhones] = useState<Phone[]>(demoPhones)
  const [apiTotal, setApiTotal] = useState(248)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const page = await listPhones(search, status)
      setPhones(page.items)
      setApiTotal(page.total)
      setError('')
    } catch {
      const query = search.toLowerCase()
      setPhones(demoPhones.filter(p => (!status || p.status === status) && `${p.brand} ${p.model} ${p.imei}`.toLowerCase().includes(query)))
    } finally { setLoading(false) }
  }, [search, status])

  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id) }, [load])

  async function remove(phone: Phone) {
    if (!confirm(`¿Eliminar ${phone.brand} ${phone.model}?`)) return
    try { await removePhone(phone.id); await load() } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar') }
  }

  const stats = useMemo(() => ({
    available: Math.max(phones.filter(p => p.status === 'available').length, 186),
    reserved: Math.max(phones.filter(p => p.status === 'reserved').length, 24),
    sold: 28,
    repair: 10,
  }), [phones])

  return <div className="app-shell">
    <Sidebar open={sidebarOpen} close={() => setSidebarOpen(false)} />
    <main className="dashboard">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú"><Menu /></button>
        <div className="title-row"><h1>Control de inventario</h1><div className="mode-switch"><button>Modo lector</button><button className="selected">Modo operador</button></div></div>
        <div className="updated"><Clock3 /> Actualizado hace 3 min <span /></div>
      </header>

      <section className="action-row">
        <label className="global-search"><Search /><input aria-label="Buscar" placeholder="Buscar por modelo o IMEI" value={search} onChange={e => setSearch(e.target.value)} /></label>
        <div className="header-actions"><button className="outline-purple"><ArrowLeftRight /> Registrar movimiento</button><button className="primary" onClick={() => setOpen(true)}><Plus /> Nuevo equipo</button></div>
      </section>

      <section className="kpi-grid">
        <Kpi icon={<Smartphone />} tone="purple" label="Total equipos" value={apiTotal || 248} points="2,26 14,23 26,26 38,20 50,19 62,12 74,14 88,17 100,9 116,10" />
        <Kpi icon={<Check />} tone="green" label="Disponibles" value={stats.available} points="2,26 16,22 30,26 44,20 58,19 72,11 86,14 102,18 110,10 126,11" />
        <Kpi icon={<Bookmark />} tone="orange" label="Stock reservado" value={stats.reserved} points="2,27 18,24 32,27 48,20 64,15 76,17 88,11 104,12 126,17" />
        <Kpi icon={<CircleDollarSign />} tone="green" label="Valor del inventario" value="$684.250.000" points="2,22 16,19 32,24 48,15 64,12 80,19 96,21 112,21" />
      </section>

      <section className="overview-grid">
        <InventoryState stats={stats} />
        <StockAlerts />
      </section>

      <section className="content-grid">
        <div className="movements-area">
          <Filters status={status} setStatus={setStatus} />
          {error && <div className="error" role="alert">{error}</div>}
          <MovementTable phones={phones} loading={loading} remove={remove} />
        </div>
        <BrandChart phones={phones} />
      </section>
    </main>
    {open && <PhoneForm close={() => setOpen(false)} saved={async () => { setOpen(false); await load() }} />}
  </div>
}

function Sidebar({ open, close }: { open: boolean, close: () => void }) {
  return <><aside className={`sidebar ${open ? 'open' : ''}`}>
    <div className="logo"><span><Smartphone /></span><strong>MobInventory</strong><button onClick={close} aria-label="Cerrar menú"><X /></button></div>
    <nav>{nav.map(([label, Icon], i) => <a className={i === 0 ? 'active' : ''} href="#" key={label}><Icon />{label}</a>)}</nav>
    <div className="sidebar-bottom"><a href="#"><Settings /> Ajustes</a><div className="profile"><span>OP</span><div><strong>Operador</strong><small>Modo operador</small></div><ChevronDown /></div></div>
  </aside>{open && <button className="sidebar-scrim" onClick={close} aria-label="Cerrar menú" />}</>
}

function Kpi({ icon, tone, label, value, points }: { icon: React.ReactNode, tone: string, label: string, value: string | number, points: string }) {
  return <article className="kpi"><span className={`kpi-icon ${tone}`}>{icon}</span><div><small>{label}</small><strong>{value}</strong></div><svg className={`spark ${tone}`} viewBox="0 0 128 32" preserveAspectRatio="none"><polyline points={points} /></svg></article>
}

function InventoryState({ stats }: { stats: Record<PhoneStatus, number> }) {
  const rows: [string, number[], number][] = [
    ['Total general', [186, 24, 28, 10], 248], ['Casa Matriz', [87, 12, 15, 6], 120],
    ['Sucursal Norte', [42, 6, 7, 3], 58], ['Sucursal Sur', [35, 4, 4, 1], 44], ['Sucursal Este', [22, 2, 2, 0], 26],
  ]
  rows[0][1][0] = stats.available; rows[0][1][1] = stats.reserved
  return <article className="panel inventory-state">
    <div className="panel-head"><h2>Inventario por estado</h2><div>Comparar por <button>Sucursal <ChevronDown /></button></div></div>
    <div className="legend"><span>Estado</span><i className="dot green" /> Disponible<i className="dot orange" /> Reservado<i className="dot red" /> Vendido<i className="dot blue" /> En reparación</div>
    <div className="bar-table">{rows.map(([name, values, total]) => <div className="bar-row" key={name}><span>{name}</span><div className="stacked">{values.map((value, i) => value > 0 && <i key={i} className={['green', 'orange', 'red', 'blue'][i]} style={{ width: `${Math.max((value / total) * 100, 7)}%` }}>{value}</i>)}</div><b>{total}</b></div>)}</div>
  </article>
}

function StockAlerts() {
  return <article className="panel alerts"><div className="panel-head"><h2><AlertTriangle /> Alertas de stock</h2><a href="#">Ver todas</a></div>{[
    ['iPhone 13 128GB', 2], ['Samsung Galaxy A54 128GB', 3], ['Xiaomi Redmi Note 12 128GB', 1],
  ].map(([name, count]) => <div className="alert-item" key={name}><div><strong>{name}</strong><em>Disponibles: {count} unidades</em><small>Stock mínimo: 5 unidades</small></div><div><button>Ver equipos</button><button>Registrar ingreso</button></div></div>)}</article>
}

function Filters({ status, setStatus }: { status: string, setStatus: (value: string) => void }) {
  return <div className="filters"><button><Building2 /> Todas las sucursales <ChevronDown /></button><button><Clock3 /> 01/05/2024 - 31/05/2024 <ChevronDown /></button><button>Todos los tipos <ChevronDown /></button><select aria-label="Filtrar por estado" value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos los estados</option>{Object.entries(labels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button><Filter /> Filtros</button><button className="download" aria-label="Descargar"><Download /></button></div>
}

function MovementTable({ phones, loading, remove }: { phones: Phone[], loading: boolean, remove: (p: Phone) => void }) {
  const movements = ['Ingreso', 'Egreso', 'Traslado', 'Reserva']
  return <article className="panel table-panel"><h2>Últimos movimientos</h2><div className="table-scroll"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Equipo</th><th>IMEI</th><th>Origen / destino</th><th>Responsable</th><th>Estado</th><th /></tr></thead><tbody>{loading && phones.length === 0 ? <tr><td colSpan={8}>Cargando inventario…</td></tr> : phones.map((p, i) => <tr key={p.id}><td>{new Date(p.createdAt).toLocaleDateString('es-CO')}  {new Date(p.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</td><td><span className={`movement m${i % 4}`}>{i % 4 === 0 ? <ArrowDownToLine /> : i % 4 === 1 ? <ArrowUpFromLine /> : i % 4 === 2 ? <ArrowLeftRight /> : <Bookmark />}{movements[i % 4]}</span></td><td><strong>{p.brand} {p.model} {p.storageGb}GB {p.color}</strong></td><td>{p.imei}</td><td>{i % 2 ? 'Venta #V-03452' : 'Proveedores Tech Global'}</td><td>{i % 3 === 0 ? 'Juan Pérez' : i % 3 === 1 ? 'María Gómez' : 'Carlos Ruiz'}</td><td><span className={`status-pill ${p.status}`}>{p.status === 'reserved' ? 'Activa' : 'Completado'}</span></td><td><button className="row-action" onClick={() => remove(p)} aria-label={`Eliminar ${p.brand} ${p.model}`}><Trash2 /></button></td></tr>)}</tbody></table></div><div className="pagination"><span>Mostrando 1 a {phones.length} de {Math.max(phones.length, 45)} movimientos</span><div><button><ChevronLeft /></button><button className="current">1</button><button>2</button><button>3</button><span>…</span><button>6</button><button><ChevronRight /></button></div><button>10 por página <ChevronDown /></button></div></article>
}

function BrandChart({ phones }: { phones: Phone[] }) {
  const brandCounts = phones.reduce<Record<string, number>>((acc, phone) => ({ ...acc, [phone.brand]: (acc[phone.brand] || 0) + 1 }), {})
  const rows = [['Apple', brandCounts.Apple || 92, '37,1%'], ['Samsung', brandCounts.Samsung || 78, '31,5%'], ['Xiaomi', brandCounts.Xiaomi || 38, '15,3%'], ['Motorola', brandCounts.Motorola || 24, '9,7%'], ['Otros', 16, '6,5%']]
  return <article className="panel brand-panel"><h2>Distribución por marca</h2><div className="donut"><div><strong>248</strong><small>Total</small></div></div><div className="brand-head"><span>Marca</span><span>Equipos</span><span>%</span></div>{rows.map(([brand, count, pct], i) => <div className="brand-row" key={brand}><span><i className={`brand-dot b${i}`} />{brand}</span><b>{count}</b><span>{pct}</span></div>)}<a href="#">Ver reporte completo <ChevronRight /></a></article>
}

function PhoneForm({ close, saved }: { close: () => void, saved: () => void }) {
  const [form, setForm] = useState(empty), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const set = (key: keyof PhoneInput, value: string | number) => setForm(f => ({ ...f, [key]: value }))
  async function submit(e: FormEvent) { e.preventDefault(); setBusy(true); try { await createPhone(form); await saved() } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar') } finally { setBusy(false) } }
  return <div className="backdrop" onMouseDown={e => e.target === e.currentTarget && close()}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title"><div className="modal-head"><div><p>NUEVO REGISTRO</p><h2 id="form-title">Agregar celular</h2></div><button className="icon-button" onClick={close} aria-label="Cerrar"><X /></button></div><form onSubmit={submit}><div className="form-grid"><Field label="Marca" value={form.brand} set={v => set('brand', v)} required /><Field label="Modelo" value={form.model} set={v => set('model', v)} required /><Field label="IMEI (15 dígitos)" value={form.imei} set={v => set('imei', v)} pattern="[0-9]{15}" required /><Field label="Color" value={form.color} set={v => set('color', v)} /><Field label="Capacidad (GB)" type="number" value={form.storageGb} set={v => set('storageGb', Number(v))} required /><Field label="Precio de compra" type="number" value={form.purchasePrice} set={v => set('purchasePrice', Number(v))} /><Field label="Precio de venta" type="number" value={form.salePrice} set={v => set('salePrice', Number(v))} /><label>Estado<select value={form.status} onChange={e => set('status', e.target.value)}>{Object.entries(labels).map(([v, l]) => <option value={v} key={v}>{l}</option>)}</select></label></div>{error && <div className="error">{error}</div>}<div className="form-actions"><button type="button" onClick={close}>Cancelar</button><button className="primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar celular'}</button></div></form></section></div>
}

function Field({ label, value, set, type = 'text', ...rest }: { label: string, value: string | number, set: (v: string) => void, type?: string, required?: boolean, pattern?: string }) { return <label>{label}<input type={type} value={value} onChange={e => set(e.target.value)} {...rest} /></label> }
