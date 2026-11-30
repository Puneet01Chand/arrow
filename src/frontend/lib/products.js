// Maps a catalogue product (src/types/product.ts) onto the Aerovate 3D shuttle.
// Products that are not shuttlecocks have no model and show their photo.

const SHUTTLE_CATEGORIES = ['feather-shuttlecocks', 'nylon-shuttlecocks']

export const isShuttle = (product) => SHUTTLE_CATEGORIES.includes(product.category)

// "AR No. 3" → "AR NO. 3", printed on the model's band.
function rangeLabel(product) {
  const range = product.information?.specifications?.find(([k]) => k === 'Range')?.[1]
  const fromName = product.name.match(/\bAR\s*No\.?\s*\d+/i)?.[0]
  return (range || fromName || product.name.split(' ').slice(0, 3).join(' ')).toUpperCase()
}

export function modelFor(product) {
  if (product.category === 'nylon-shuttlecocks') return { variant: 'training', label: rangeLabel(product) }
  if (product.category !== 'feather-shuttlecocks') return null
  const label = rangeLabel(product)
  // The top of the feather range gets the white tournament finish.
  return { variant: /\bNO\.?\s*3$/.test(label) ? 'tournament' : 'club', label }
}

// Speed variants are labelled "Speed 77 · medium".
export const speedOf = (variant) => variant?.label.match(/\b7\d\b/)?.[0] ?? null
export const hintOf = (variant) => variant?.label.split('·')[1]?.trim() ?? null

export const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN')
