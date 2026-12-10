import { asset } from '../lib/asset'
// GST tax invoice as PDF (client-side). Uses jsPDF + autotable, loaded only when needed.
// Intra-state (buyer in Maharashtra) → CGST + SGST; otherwise IGST.
// Note: standard PDF fonts have no ₹ glyph, so amounts print as "Rs.".

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
function two(n) { return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}` }
function three(n) { const h = Math.floor(n / 100), r = n % 100; return [h ? `${ONES[h]} Hundred` : '', r ? two(r) : ''].filter(Boolean).join(' ') }
/** Indian numbering: 12,34,567 → "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven" */
export function inWords(amount) {
  const rupees = Math.floor(amount), paise = Math.round((amount - rupees) * 100)
  if (rupees === 0 && paise === 0) return 'Zero Rupees Only'
  const parts = []
  let n = rupees
  const crore = Math.floor(n / 1e7); n %= 1e7
  const lakh = Math.floor(n / 1e5); n %= 1e5
  const thousand = Math.floor(n / 1000); n %= 1000
  if (crore) parts.push(`${three(crore)} Crore`)
  if (lakh) parts.push(`${two(lakh)} Lakh`)
  if (thousand) parts.push(`${two(thousand)} Thousand`)
  if (n) parts.push(three(n))
  let s = `${parts.join(' ') || 'Zero'} ${rupees === 1 ? 'Rupee' : 'Rupees'}`
  if (paise) s += ` and ${two(paise)} Paise`
  return s + ' Only'
}

const rs = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const r2 = (n) => Math.round(n * 100) / 100

export function isIntraState(order, settings) {
  const gstin = order.customer?.gstin || ''
  if (/^\d{2}/.test(gstin)) return gstin.slice(0, 2) === (settings.stateCode || '27')
  const pin = Number(String(order.customer?.pincode || '').slice(0, 2))
  return (settings.stateCode || '27') === '27' ? pin >= 40 && pin <= 44 : true
}

export async function downloadInvoice(order, settings) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const docPdf = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = docPdf.internal.pageSize.getWidth()
  const M = 40
  const intra = isIntraState(order, settings)
  const saffron = [255, 107, 0]

  // Header band
  docPdf.setFillColor(12, 34, 20)
  docPdf.rect(0, 0, W, 86, 'F')
  try {
    const logo = await fetch(asset('/img/logo.jpg')).then((r) => r.blob()).then((b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b) }))
    docPdf.addImage(logo, 'JPEG', M, 18, 50, 50)
  } catch { /* logo optional */ }
  docPdf.setTextColor(255, 255, 255)
  docPdf.setFont('helvetica', 'bold'); docPdf.setFontSize(20)
  docPdf.text(settings.legalName || 'Satish Art', M + 62, 42)
  docPdf.setFont('helvetica', 'normal'); docPdf.setFontSize(9)
  docPdf.text(`${settings.address || ''}`, M + 62, 57, { maxWidth: 300 })
  docPdf.text(`${settings.phone || ''}  ·  ${settings.email || ''}`, M + 62, 70)
  docPdf.setFont('helvetica', 'bold'); docPdf.setFontSize(14)
  docPdf.setTextColor(...saffron)
  docPdf.text('TAX INVOICE', W - M, 40, { align: 'right' })
  docPdf.setTextColor(255, 255, 255); docPdf.setFontSize(9); docPdf.setFont('helvetica', 'normal')
  docPdf.text(`GSTIN: ${settings.gstin || '—'}`, W - M, 56, { align: 'right' })
  docPdf.text(`State: ${settings.state || 'Maharashtra'} (${settings.stateCode || '27'})`, W - M, 70, { align: 'right' })

  // Meta + parties
  docPdf.setTextColor(17, 24, 39)
  let y = 112
  docPdf.setFontSize(9); docPdf.setFont('helvetica', 'bold')
  docPdf.text('Invoice No.', M, y); docPdf.text('Invoice Date', M + 150, y); docPdf.text('Order No.', M + 270, y); docPdf.text('Payment', M + 390, y)
  docPdf.setFont('helvetica', 'normal')
  y += 14
  docPdf.text(order.invoiceNo || '—', M, y)
  docPdf.text(order.invoiceDate ? new Date(order.invoiceDate).toLocaleDateString('en-IN') : '—', M + 150, y)
  docPdf.text(order.orderNo, M + 270, y)
  docPdf.text(order.paymentId ? `Paid online (${order.paymentId})` : order.payMode === 'online' ? 'Online – pending' : 'Pay later', M + 390, y, { maxWidth: W - M - (M + 390) })

  y += 26
  docPdf.setDrawColor(230, 226, 220); docPdf.line(M, y - 12, W - M, y - 12)
  const c = order.customer || {}
  docPdf.setFont('helvetica', 'bold'); docPdf.text('Bill to / Ship to', M, y)
  docPdf.setFont('helvetica', 'normal')
  const billLines = [c.name, c.address, `${c.city || ''} ${c.pincode || ''}`.trim(), `Phone: +91 ${c.phone}`, c.email, c.gstin ? `GSTIN: ${c.gstin}` : 'Unregistered (B2C)']
    .filter(Boolean)
  docPdf.text(billLines, M, y + 14, { maxWidth: 300 })
  docPdf.setFont('helvetica', 'bold'); docPdf.text('Place of supply', M + 330, y)
  docPdf.setFont('helvetica', 'normal')
  docPdf.text(intra ? `${settings.state || 'Maharashtra'} (${settings.stateCode || '27'}) — intra-state` : 'Outside ' + (settings.state || 'Maharashtra') + ' — inter-state (IGST)', M + 330, y + 14, { maxWidth: W - M - (M + 330) })
  y += 14 + billLines.length * 12 + 14

  // Items
  const head = intra
    ? [['#', 'Item', 'HSN', 'Qty', 'Rate', 'Taxable', 'CGST', 'SGST', 'Total']]
    : [['#', 'Item', 'HSN', 'Qty', 'Rate', 'Taxable', 'IGST', 'Total']]
  let taxable = 0, taxTotal = 0
  const body = (order.items || []).map((l, i) => {
    const rate = Number(l.gstRate ?? 18)
    const tax = l.gst != null ? l.gst : r2((l.amount * rate) / 100)
    taxable += l.amount; taxTotal += tax
    const name = `${l.name?.en || l.id}${l.color ? ` (${l.color})` : ''}${l.design?.text ? `\nDesign: "${l.design.text}"` : ''}`
    const base = [i + 1, name, l.hsn || '', `${l.qty} ${l.unit === 'sqft' ? 'sqft' : 'pcs'}`, rs(l.price), rs(l.amount)]
    return intra
      ? [...base, `${rate / 2}%\n${rs(tax / 2)}`, `${rate / 2}%\n${rs(tax / 2)}`, rs(l.amount + tax)]
      : [...base, `${rate}%\n${rs(tax)}`, rs(l.amount + tax)]
  })
  autoTable(docPdf, {
    startY: y, head, body, theme: 'grid', margin: { left: M, right: M },
    styles: { fontSize: 8.5, cellPadding: 5, lineColor: [230, 226, 220], lineWidth: 0.5, textColor: [17, 24, 39] },
    headStyles: { fillColor: [255, 107, 0], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: intra ? 130 : 170 }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'right' } },
  })
  y = docPdf.lastAutoTable.finalY + 16

  // Totals
  const total = r2(taxable + taxTotal)
  const rows = intra
    ? [['Taxable value', rs(taxable)], ['CGST', rs(taxTotal / 2)], ['SGST', rs(taxTotal / 2)], ['Grand total', rs(total)]]
    : [['Taxable value', rs(taxable)], ['IGST', rs(taxTotal)], ['Grand total', rs(total)]]
  autoTable(docPdf, {
    startY: y, body: rows, theme: 'plain', margin: { left: W - M - 220, right: M }, tableWidth: 220,
    styles: { fontSize: 9.5, cellPadding: 4 }, columnStyles: { 1: { halign: 'right' } },
    didParseCell: (d) => { if (d.row.index === rows.length - 1) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fontSize = 11 } },
  })
  docPdf.setFontSize(9); docPdf.setFont('helvetica', 'bold')
  docPdf.text('Amount in words:', M, y + 12)
  docPdf.setFont('helvetica', 'normal')
  docPdf.text(inWords(total), M, y + 26, { maxWidth: W - M * 2 - 240 })
  y = Math.max(docPdf.lastAutoTable.finalY, y + 40) + 24

  // Bank / terms / signature
  docPdf.setDrawColor(230, 226, 220); docPdf.line(M, y - 10, W - M, y - 10)
  const left = []
  if (settings.bank) left.push(`Bank: ${settings.bank}`)
  if (settings.upi) left.push(`UPI: ${settings.upi}`)
  if (settings.terms) left.push(`Terms: ${settings.terms}`)
  docPdf.setFontSize(8.5)
  docPdf.text(left, M, y + 4, { maxWidth: 320 })
  docPdf.setFont('helvetica', 'bold')
  docPdf.text(`For ${settings.legalName || 'Satish Art'}`, W - M, y + 4, { align: 'right' })
  docPdf.setFont('helvetica', 'normal')
  docPdf.text('Authorised signatory', W - M, y + 48, { align: 'right' })
  docPdf.setTextColor(120)
  docPdf.text('This is a computer-generated invoice.', W / 2, docPdf.internal.pageSize.getHeight() - 24, { align: 'center' })

  docPdf.save(`Invoice-${(order.invoiceNo || order.orderNo).replace(/\//g, '-')}.pdf`)
}

/** Orders → CSV (opens in Excel / Google Sheets). */
export function ordersToCsv(orders) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const head = ['Order No', 'Date', 'Status', 'Customer', 'Phone', 'City', 'PIN', 'GSTIN', 'Items', 'Subtotal', 'GST', 'Total', 'Payment', 'Payment ID', 'Invoice No']
  const rows = orders.map((o) => [
    o.orderNo, o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '', o.status, o.customer?.name, o.customer?.phone, o.customer?.city,
    o.customer?.pincode, o.customer?.gstin, (o.items || []).map((l) => `${l.name?.en || l.id} x ${l.qty}`).join('; '),
    o.subtotal, o.gst, o.total, o.payMode, o.paymentId || '', o.invoiceNo || '',
  ])
  const csv = [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `satish-art-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
