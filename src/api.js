export async function api(path, body) {
  const r = await fetch(`/api/${path}`, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await r.json()
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status })
  return data
}
