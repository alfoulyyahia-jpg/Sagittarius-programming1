import { jsPDF } from 'jspdf';
import { format } from 'date-fns';

const INK = [24, 18, 43];
const VIOLET = [124, 58, 237];
const ORCHID = [192, 38, 211];

const courseLine = (cert) => {
  const language = cert.language ? ` (${String(cert.language).replace('_', ' ')})` : '';
  return `This is to certify that ${cert.student_name} has successfully completed the ${cert.track_title}${language} course on the SAGITTARIUS platform and fulfilled the required learning and assessment activities.`;
};

// A4 landscape, print-ready: same layout for the download and for printing.
export function downloadCertificatePdf(cert) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFillColor(...INK);
  doc.rect(0, 0, 297, 210, 'F');

  doc.setFillColor(...VIOLET);
  doc.rect(0, 0, 297, 6, 'F');
  doc.setFillColor(...ORCHID);
  doc.rect(0, 204, 297, 6, 'F');

  doc.setDrawColor(167, 139, 250);
  doc.setLineWidth(0.7);
  doc.rect(12, 16, 273, 178);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text('SAGITTARIUS', 148.5, 38, { align: 'center' });

  doc.setFontSize(11);
  doc.setTextColor(196, 181, 253);
  doc.text('PROGRAMMING ACADEMY', 148.5, 45, { align: 'center' });

  doc.setDrawColor(139, 92, 246);
  doc.line(108, 50, 189, 50);

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('CERTIFICATE OF COMPLETION', 148.5, 60, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(230, 226, 245);
  doc.text('This is to certify that', 148.5, 76, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text(cert.student_name || 'Student', 148.5, 90, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(230, 226, 245);
  doc.text(doc.splitTextToSize(courseLine(cert), 220), 148.5, 104, { align: 'center' });

  if (cert.result_status) {
    doc.setFontSize(10);
    doc.setTextColor(196, 181, 253);
    doc.text(String(cert.result_status), 148.5, 126, { align: 'center' });
  }

  doc.setDrawColor(139, 92, 246);
  doc.line(40, 158, 100, 158);
  doc.line(197, 158, 257, 158);

  doc.setFontSize(9);
  doc.setTextColor(196, 181, 253);
  doc.text(format(new Date(cert.issued_date || Date.now()), 'MMMM d, yyyy'), 40, 165);
  doc.text(String(cert.signature_name || 'SAGITTARIUS Academy'), 197, 165);
  doc.text('Date', 40, 170);
  doc.text('Authorised signature', 197, 170);

  doc.setFontSize(8);
  doc.setTextColor(150, 140, 180);
  doc.text(`Certificate ID: ${cert.tracking_id}`, 12 + 3, 190);
  doc.text('Verify at sagittarius-programming.base44.app/verify', 297 - 15, 190, { align: 'right' });

  doc.save(`SAGITTARIUS-${cert.tracking_id}.pdf`);
}

export function printCertificate(cert) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${cert.tracking_id}</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    body { margin:0; font-family: Georgia, 'Times New Roman', serif; background:#18122b; color:#fff; }
    .sheet { width:297mm; height:210mm; padding:16mm; box-sizing:border-box; display:flex; flex-direction:column; align-items:center; justify-content:center; }
    .frame { border:1px solid #a78bfa; padding:18mm 20mm; width:100%; height:100%; box-sizing:border-box; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }
    .brand { font-family: Helvetica, Arial, sans-serif; letter-spacing:.35em; font-size:22px; font-weight:700; }
    .sub { color:#c4b5fd; font-size:11px; letter-spacing:.3em; margin-top:6px; font-family:Helvetica,Arial,sans-serif; }
    .rule { width:60mm; height:1px; background:#8b5cf6; margin:16px 0 22px; }
    h1 { font-size:15px; letter-spacing:.22em; font-weight:500; margin:0 0 18px; font-family:Helvetica,Arial,sans-serif; }
    .name { font-size:34px; margin:0; font-weight:700; }
    .body { max-width:200mm; line-height:1.7; color:#e6e2f5; font-size:14px; margin-top:14px; }
    .result { color:#c4b5fd; font-size:12px; margin-top:12px; }
    .foot { display:flex; justify-content:space-between; width:100%; margin-top:auto; font-family:Helvetica,Arial,sans-serif; font-size:10px; color:#c4b5fd; }
    .sig { border-top:1px solid #8b5cf6; padding-top:6px; min-width:60mm; text-align:center; }
  </style></head><body>
  <div class="sheet"><div class="frame">
    <div class="brand">SAGITTARIUS</div><div class="sub">PROGRAMMING ACADEMY</div>
    <div class="rule"></div>
    <h1>CERTIFICATE OF COMPLETION</h1>
    <div>This is to certify that</div>
    <p class="name">${cert.student_name || 'Student'}</p>
    <p class="body">${courseLine(cert)}</p>
    ${cert.result_status ? `<p class="result">${cert.result_status}</p>` : ''}
    <div class="foot">
      <div class="sig">${format(new Date(cert.issued_date || Date.now()), 'MMMM d, yyyy')}<br/>Date</div>
      <div class="sig">${cert.signature_name || 'SAGITTARIUS Academy'}<br/>Authorised signature</div>
    </div>
    <div class="foot" style="margin-top:6mm"><span>Certificate ID: ${cert.tracking_id}</span><span>Verify at sagittarius-programming.base44.app/verify</span></div>
  </div></div>
  <script>window.onload = () => { window.print(); };</script>
  </body></html>`;
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
}